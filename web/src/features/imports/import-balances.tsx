import { useEffect, useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"

import type {
  IdentifiableStagedTransaction,
  ImportAnswer,
  ImportBalanceCheck,
  ImportBalanceChecks,
  ImportEnteredBalance,
  ImportUnlistedMovement,
} from "@/api"
import {
  DataTable,
  Row,
  Section,
  Stack,
  type DataTableColumn,
} from "@/components/primitives"
import type {
  LedgerTransactionRow,
  LookupIndex,
} from "@/features/transactions/api"
import { accountLabel } from "@/lib/domain/refs"
import { countOf, formatDateStamp } from "@/lib/format"

import type { ImportSessionParams } from "./api"
import { useAnswerAsks } from "./api"
import {
  accountNames,
  isOff,
  ledgerRow,
  notOnStatementAnswer,
  quantityText,
  type AnswerAsk,
  type PinItems,
} from "./changes"
import type { BalanceAsk } from "./import-items"
import { NamedAccount } from "./import-transactions"
import type { SourceCopy } from "./status"

interface AdjustmentOffer {
  readonly item: IdentifiableStagedTransaction
  readonly ledger: LedgerTransactionRow
  readonly accountId: string
  readonly assetId: number
  readonly quantity: string
}

function adjustmentOffer(
  item: IdentifiableStagedTransaction,
  lookup: LookupIndex
): AdjustmentOffer | undefined {
  const { transaction } = item
  if (item.kind !== "adjustment") return undefined
  if (
    transaction.type !== "cash_transfer_in" &&
    transaction.type !== "cash_transfer_out"
  )
    return undefined
  return {
    item,
    ledger: ledgerRow(item, lookup),
    accountId: transaction.entry.account_id,
    assetId: transaction.entry.asset_id,
    quantity: String(transaction.entry.amount),
  }
}

function positionName(lookup: LookupIndex, accountId: string, assetId: number) {
  const account = lookup.accounts.get(accountId)
  return {
    account: account === undefined ? "this account" : accountLabel(account),
    ticker: lookup.assets.get(assetId)?.ticker ?? "",
  }
}

function balanceAnswer(quantity: string): ImportAnswer {
  const answer = { kind: "no_checkpoint", choice: "enter_balance", quantity }
  return answer as ImportAnswer
}

const BALANCE = /^-?\d+(\.\d+)?$/

// Statements often write a decimal comma; the server takes a dot.
function readBalance(text: string): string | null {
  const quantity = text
    .replace(/\s/g, "")
    .replace(/^\+/, "")
    .replace(/^[−–]/, "-")
    .replace(",", ".")
  return BALANCE.test(quantity) ? quantity : null
}

function EnterBalanceForm({
  params,
  askKey,
  label,
  focusOnMount = false,
  onEntered,
}: {
  params: ImportSessionParams
  askKey: string
  label: string
  focusOnMount?: boolean
  onEntered?: () => void
}) {
  const answer = useAnswerAsks(params)
  const [value, setValue] = useState("")
  const [invalid, setInvalid] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focusOnMount) inputRef.current?.focus()
  }, [focusOnMount])

  return (
    <form
      data-slot="import-balance-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const quantity = readBalance(value)
        if (quantity === null) {
          setInvalid(true)
          inputRef.current?.focus()
          return
        }
        answer.mutate(
          { answers: [{ askKey, answer: balanceAnswer(quantity) }] },
          { ...(onEntered === undefined ? {} : { onSuccess: onEntered }) }
        )
      }}
    >
      <Row wrap align="end" gap={2}>
        <Field invalid={invalid ? true : undefined}>
          <FieldLabel>{label}</FieldLabel>
          <Input
            ref={inputRef}
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setInvalid(false)
            }}
          />
          {invalid ? (
            <FieldError match>Enter a balance, like 1234.56.</FieldError>
          ) : null}
        </Field>
        <Button
          type="submit"
          disabled={value.trim() === "" || answer.isPending}
          focusableWhenDisabled
        >
          Check balance
        </Button>
      </Row>
    </form>
  )
}

function UnlistedRows({
  title,
  rows,
  amount,
  lookup,
  busy,
  onAnswer,
}: {
  title: string
  rows: readonly ImportUnlistedMovement[]
  amount: (value: string) => string
  lookup: LookupIndex
  busy: boolean
  onAnswer?: AnswerAsk
}) {
  if (rows.length === 0) return null
  const groups = new Map<string, ImportUnlistedMovement[]>()
  for (const row of rows) {
    const key = row.ask_key ?? row.transaction_id
    groups.set(key, [...(groups.get(key) ?? []), row])
  }

  return (
    <Stack gap={1}>
      <h4>{title}</h4>
      <ul aria-label={title} data-slot="import-balance-lines">
        {[...groups.values()].map((group) => {
          const first = group[0]
          if (first === undefined) return null
          const askKey = first.ask_key ?? null
          const others = accountNames(lookup, first.other_account_ids)
          const subject =
            group.length > 1
              ? `the ${countOf(group.length, "part")} of ${first.description ?? "this payment"}`
              : [formatDateStamp(first.date), first.description]
                  .filter(Boolean)
                  .join(" ")
          return (
            <li key={askKey ?? first.transaction_id}>
              <Stack gap={0}>
                {group.map((row) => (
                  <Row key={row.transaction_id} wrap>
                    <Link
                      to="/transactions"
                      search={{ tx: row.transaction_id }}
                    >
                      {[
                        formatDateStamp(row.date),
                        row.description,
                        amount(row.quantity),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Link>
                    {row.explains_difference ? (
                      <span data-slot="badge" data-variant="outline">
                        Explains the difference
                      </span>
                    ) : null}
                  </Row>
                ))}
                {group.length > 1 ? (
                  <span data-slot="cell-note">Parts of one split payment</span>
                ) : null}
                {first.other_account_ids.length === 0 ||
                first.may_book_later ? null : askKey === null ? (
                  <span data-slot="cell-note">
                    Also reported for {others}; check which account it came
                    from.
                  </span>
                ) : (
                  <span data-slot="cell-note">
                    Deleting it also removes it from {others}.
                  </span>
                )}
              </Stack>
              {onAnswer === undefined || askKey === null ? null : (
                <Row wrap>
                  {first.deleting ? (
                    <>
                      <span data-slot="badge" data-variant="destructive">
                        Deleted on apply
                      </span>
                      <Button
                        data-size="sm"
                        aria-label={`Keep ${subject}`}
                        disabled={busy}
                        focusableWhenDisabled
                        onClick={() =>
                          onAnswer(askKey, notOnStatementAnswer("keep"))
                        }
                      >
                        Keep
                      </Button>
                    </>
                  ) : (
                    <Button
                      data-size="sm"
                      aria-label={`Delete ${subject} on apply`}
                      disabled={busy}
                      focusableWhenDisabled
                      onClick={() =>
                        onAnswer(askKey, notOnStatementAnswer("delete"))
                      }
                    >
                      Delete on apply
                    </Button>
                  )}
                </Row>
              )}
            </li>
          )
        })}
      </ul>
    </Stack>
  )
}

// What is behind an account that is off, or a balance the person entered: the periods
// that do not add up, the adjustments offered for them, and ledger transactions the
// statement does not list.
function BalanceDetail({
  params,
  check,
  entered,
  lookup,
  adjustments,
  sourceCopy,
  editable,
  busy,
  onPin,
  onAnswer,
}: {
  params: ImportSessionParams
  check: ImportBalanceCheck
  entered: ImportEnteredBalance | undefined
  lookup: LookupIndex
  adjustments: readonly AdjustmentOffer[]
  sourceCopy: SourceCopy
  editable: boolean
  busy: boolean
  onPin: PinItems
  onAnswer: AnswerAsk
}) {
  const [changing, setChanging] = useState(false)
  const ownAdjustments = adjustments.filter(
    (offer) =>
      offer.accountId === check.account_id && offer.assetId === check.asset_id
  )
  const added = ownAdjustments.filter((own) => own.item.verb === "add")
  const { account: name, ticker } = positionName(
    lookup,
    check.account_id,
    check.asset_id
  )
  const amount = (value: string) =>
    quantityText(value, lookup.assets.get(check.asset_id))
  const offFromStart = Number(check.starting_off_by) !== 0
  if (
    entered === undefined &&
    !offFromStart &&
    check.changes.length === 0 &&
    added.length === 0 &&
    check.unlisted.length === 0
  ) {
    return null
  }
  const headingId = `import-balance-${check.account_id}-${String(check.asset_id)}`

  return (
    <section data-slot="import-balance-detail" aria-labelledby={headingId}>
      <h3 id={headingId}>
        {name} · {ticker}
      </h3>
      {entered === undefined &&
      !offFromStart &&
      check.changes.length === 0 &&
      added.length === 0 ? null : (
        <ul data-slot="import-balance-lines">
          {entered === undefined ? null : (
            <li>
              <span>
                Balance you entered: {amount(entered.quantity)} at the end of{" "}
                {formatDateStamp(entered.date)}
              </span>
              {editable && !changing ? (
                <Button
                  data-size="sm"
                  aria-label={`Change balance of ${name} in ${ticker}`}
                  onClick={() => {
                    setChanging(true)
                  }}
                >
                  Change balance
                </Button>
              ) : null}
            </li>
          )}
          {editable && entered !== undefined && changing ? (
            <li>
              <EnterBalanceForm
                params={params}
                askKey={entered.ask_key}
                label={`Balance of ${name} in ${ticker} at the end of ${formatDateStamp(entered.as_of_date)}`}
                focusOnMount
                onEntered={() => {
                  setChanging(false)
                }}
              />
            </li>
          ) : null}
          {offFromStart ? (
            <li>
              <span>
                Off by {amount(check.starting_off_by)} before the first balance.
              </span>
            </li>
          ) : null}
          {check.changes.map((change) => {
            const day = formatDateStamp(change.through)
            const key = `${change.after}:${change.through}`
            if (change.after === change.through) {
              return (
                <li key={key}>
                  <span>
                    {day}: two statements disagree by {amount(change.change)}.
                    Remove the file that belongs to another account and add it
                    again.
                  </span>
                </li>
              )
            }
            const offer = change.explained
              ? undefined
              : ownAdjustments.find(
                  (own) =>
                    own.item.verb !== "add" &&
                    formatDateStamp(own.ledger.date) === day
                )
            return (
              <li key={key}>
                <Stack gap={0}>
                  <span>
                    {formatDateStamp(change.after)} to {day}:{" "}
                    {amount(change.change)}
                  </span>
                  {change.awaits_answer ? (
                    <span data-slot="cell-note">
                      Settle the possible duplicate on these dates first.
                    </span>
                  ) : null}
                </Stack>
                {offer === undefined || !editable ? null : (
                  <Button
                    data-size="sm"
                    aria-label={`Add adjustment of ${amount(offer.quantity)} on ${day}`}
                    disabled={busy}
                    focusableWhenDisabled
                    onClick={() => onPin([offer.item.id], "add")}
                  >
                    Add adjustment of {amount(offer.quantity)}
                  </Button>
                )}
              </li>
            )
          })}
          {added.map((own) => {
            const day = formatDateStamp(own.ledger.date)
            return (
              <li key={own.item.id}>
                <span>
                  Adjustment added: {amount(own.quantity)} on {day}
                </span>
                {editable ? (
                  <Button
                    data-size="sm"
                    aria-label={`Remove adjustment of ${amount(own.quantity)} on ${day}`}
                    disabled={busy}
                    focusableWhenDisabled
                    onClick={() => onPin([own.item.id], "auto")}
                  >
                    Remove adjustment
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      <UnlistedRows
        title={sourceCopy.notListed}
        rows={check.unlisted.filter((row) => !row.may_book_later)}
        amount={amount}
        lookup={lookup}
        busy={busy}
        {...(editable ? { onAnswer } : {})}
      />
      <UnlistedRows
        title={sourceCopy.mayBookLater}
        rows={check.unlisted.filter((row) => row.may_book_later)}
        amount={amount}
        lookup={lookup}
        busy={busy}
      />
    </section>
  )
}

function balanceResult(check: ImportBalanceCheck, lookup: LookupIndex) {
  if (!isOff(check)) return <span>Balanced</span>
  if (Number(check.final_off_by) === 0) return <span>Balanced at the end</span>
  return (
    <span data-slot="badge" data-variant="destructive">
      Off by{" "}
      {quantityText(check.final_off_by, lookup.assets.get(check.asset_id))}
    </span>
  )
}

export function ImportBalances({
  params,
  balanceChecks,
  balanceAsks,
  items,
  lookup,
  sourceCopy,
  editable,
  busy,
  onPin,
  onAnswer,
}: {
  params: ImportSessionParams
  balanceChecks: ImportBalanceChecks
  balanceAsks: readonly BalanceAsk[]
  items: readonly IdentifiableStagedTransaction[]
  lookup: LookupIndex
  sourceCopy: SourceCopy
  editable: boolean
  busy: boolean
  onPin: PinItems
  onAnswer: AnswerAsk
}) {
  const { checks, entered, unchecked } = balanceChecks
  if (checks.length === 0 && unchecked === 0) return null
  const adjustments = items.flatMap(
    (item) => adjustmentOffer(item, lookup) ?? []
  )
  const asks = editable ? balanceAsks : []
  const uncheckedRest = Math.max(0, unchecked - balanceAsks.length)

  const columns: DataTableColumn<ImportBalanceCheck>[] = [
    {
      id: "account",
      header: "Account",
      rowHeader: true,
      cell: (check) => {
        const account = lookup.accounts.get(check.account_id)
        const ticker = lookup.assets.get(check.asset_id)?.ticker ?? ""
        return (
          <Row gap={2}>
            {account === undefined ? (
              <span>This account</span>
            ) : (
              <NamedAccount account={account} />
            )}
            <span data-slot="cell-muted">{ticker}</span>
          </Row>
        )
      },
    },
    {
      id: "checked",
      header: "Checked",
      showFrom: "stacked",
      cell: (check) => (
        <Stack gap={0}>
          <span>{countOf(check.balances_checked, "balance")}</span>
          <span data-slot="cell-note">
            {formatDateStamp(check.first_date)} to{" "}
            {formatDateStamp(check.last_date)}
          </span>
        </Stack>
      ),
    },
    {
      id: "result",
      header: "Result",
      numeric: true,
      cell: (check) => balanceResult(check, lookup),
    },
  ]

  return (
    <Section title="Balances">
      {checks.length > 0 ? (
        <DataTable<ImportBalanceCheck>
          caption="Balances"
          columns={columns}
          rows={checks}
          rowKey={(check) => `${check.account_id}:${String(check.asset_id)}`}
        />
      ) : null}
      {checks.map((check) => (
        <BalanceDetail
          key={`${check.account_id}:${String(check.asset_id)}`}
          params={params}
          check={check}
          entered={entered.find(
            (balance) =>
              balance.account_id === check.account_id &&
              balance.asset_id === check.asset_id
          )}
          lookup={lookup}
          adjustments={adjustments}
          sourceCopy={sourceCopy}
          editable={editable}
          busy={busy}
          onPin={onPin}
          onAnswer={onAnswer}
        />
      ))}
      {asks.length > 0 ? (
        <Stack gap={4} render={<ul aria-label="Balances to check" />}>
          {asks.map((ask) => {
            const position = positionName(lookup, ask.account_id, ask.asset_id)
            return (
              <li key={ask.ask_key}>
                <EnterBalanceForm
                  params={params}
                  askKey={ask.ask_key}
                  label={`Balance of ${position.account} in ${position.ticker} at the end of ${formatDateStamp(ask.as_of_date)}`}
                />
              </li>
            )
          })}
        </Stack>
      ) : null}
      {uncheckedRest > 0 ? (
        <p data-slot="cell-muted">
          {countOf(uncheckedRest, "account balance")} could not be checked.
        </p>
      ) : null}
    </Section>
  )
}
