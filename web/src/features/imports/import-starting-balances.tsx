import { Button } from "@ui-sdk/react/button"

import type { IdentifiableStagedTransaction } from "@/api"
import { useShellWidth } from "@/components/layout/breakpoints"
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
import { AccountMark } from "@/features/transactions/explore/account-mark"
import { AmountStack } from "@/features/transactions/explore/amount-stack"
import { accountLabel } from "@/lib/domain/refs"
import { formatDateStamp } from "@/lib/format"

import { ledgerRow, STARTING_BALANCES_ID, type PinItems } from "./changes"

interface StartRow {
  readonly item: IdentifiableStagedTransaction
  readonly ledger: LedgerTransactionRow
}

export function ImportStartingBalances({
  items,
  lookup,
  busy,
  onPin,
}: {
  items: readonly IdentifiableStagedTransaction[]
  lookup: LookupIndex
  busy: boolean
  onPin: PinItems
}) {
  const phone = useShellWidth() === "phone"
  if (items.length === 0) return null

  const rows: StartRow[] = items.map((item) => ({
    item,
    ledger: ledgerRow(item, lookup),
  }))
  const nameOf = ({ ledger }: StartRow) =>
    ledger.account === null ? "this account" : accountLabel(ledger.account)
  const subjectOf = (row: StartRow) =>
    `the starting balance of ${nameOf(row)} on ${formatDateStamp(row.ledger.date)}`

  const decide = (row: StartRow) => (
    <Row justify={phone ? "start" : "end"}>
      <Button
        data-size="sm"
        aria-label={`Add ${subjectOf(row)}`}
        disabled={busy}
        focusableWhenDisabled
        onClick={() => onPin([row.item.id], "add")}
      >
        Add
      </Button>
      <Button
        data-size="sm"
        aria-label={`Skip ${subjectOf(row)}`}
        disabled={busy}
        focusableWhenDisabled
        onClick={() => onPin([row.item.id], "skip")}
      >
        Skip
      </Button>
    </Row>
  )

  const columns: DataTableColumn<StartRow>[] = [
    {
      id: "account",
      header: "Account",
      rowHeader: true,
      cell: (row) => (
        <Stack gap={0} align="start">
          <span data-slot="ledger-account">
            {row.ledger.account === null ? null : (
              <AccountMark account={row.ledger.account} />
            )}
            <Stack gap={0} align="start">
              {nameOf(row)}
              <span data-slot="cell-note">
                {formatDateStamp(row.ledger.date)}
              </span>
            </Stack>
          </span>
          {phone ? (
            <span data-slot="import-inline-decision">{decide(row)}</span>
          ) : null}
        </Stack>
      ),
    },
    {
      id: "amount",
      header: "Balance",
      numeric: true,
      cell: ({ ledger }) => <AmountStack row={ledger} />,
    },
    ...(phone
      ? []
      : [
          {
            id: "decision",
            header: <span data-slot="visually-hidden">Decision</span>,
            cell: decide,
          },
        ]),
  ]

  return (
    <Section
      id={STARTING_BALANCES_ID}
      title="Starting balances"
      description="What an account held before its first imported row. Add it and the account's balance matches the statement."
      actions={
        items.length > 1 ? (
          <Button
            disabled={busy}
            focusableWhenDisabled
            onClick={() =>
              onPin(
                items.map((item) => item.id),
                "add"
              )
            }
          >
            Add all starting balances
          </Button>
        ) : null
      }
    >
      <div data-slot="ledger-table">
        <DataTable<StartRow>
          caption="Starting balances"
          columns={columns}
          rows={rows}
          rowKey={(row) => row.item.id}
        />
      </div>
    </Section>
  )
}
