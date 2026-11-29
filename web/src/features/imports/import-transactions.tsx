import { useMemo, useState, type ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { ArrowRightIcon, EllipsisIcon } from "lucide-react"

import type { IdentifiableStagedTransaction, ImportItemVerb } from "@/api"
import { useShellWidth } from "@/components/layout/breakpoints"
import {
  DataTable,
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
import { isOwnTransfer } from "@/features/transactions/explore/presentation"
import { RowIcon } from "@/features/transactions/explore/row-icon"
import type { AccountRef } from "@/lib/domain/refs"
import { accountLabel } from "@/lib/domain/refs"
import { countOf, formatCount, formatDateStamp } from "@/lib/format"

import {
  isUndecidedStart,
  ledgerRow,
  notOnStatementAnswer,
  TRANSACTIONS_ID,
  type AnswerAsk,
  type PinItems,
} from "./changes"
import { AMEND_REFUSAL_NOTE, KIND_LABEL, VERB_LABEL } from "./status"

type VerbFilter = ImportItemVerb | "all"

const VERB_ORDER: readonly ImportItemVerb[] = ["add", "amend", "skip", "delete"]

// A statement can run to thousands of rows; the table draws them a page at a time.
const FIRST_PAGE = 50
const NEXT_PAGE = 100
const SEARCH_FROM = 10

interface TableRow {
  readonly item: IdentifiableStagedTransaction
  readonly ledger: LedgerTransactionRow
  readonly day: string
}

interface Choice {
  readonly label: string
  readonly run: () => Promise<void>
}

export function NamedAccount({ account }: { account: AccountRef }) {
  return (
    <span data-slot="ledger-account">
      <AccountMark account={account} />
      {accountLabel(account)}
    </span>
  )
}

// A transfer joined from two rows names both of its accounts, as the ledger does.
function AccountCell({ ledger }: { ledger: LedgerTransactionRow }) {
  const from = isOwnTransfer(ledger)
    ? ledger.legs.find((leg) => leg.placement !== "incoming")
    : undefined
  const to = isOwnTransfer(ledger)
    ? ledger.legs.find((leg) => leg.placement === "incoming")
    : undefined
  if (from !== undefined && to !== undefined) {
    return (
      <span data-slot="ledger-route">
        <NamedAccount account={from.account} />
        <span data-slot="ledger-route-end">
          <ArrowRightIcon aria-label="to" />
          <NamedAccount account={to.account} />
        </span>
      </span>
    )
  }
  const account = ledger.account ?? ledger.accounts[0]
  return account === undefined ? null : <NamedAccount account={account} />
}

function searchText({ ledger }: TableRow): string {
  return [
    ledger.description.primary,
    ledger.description.detail,
    ledger.category?.name,
    ledger.typeName,
    ...ledger.accounts.map(accountLabel),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
}

export function ImportTransactions({
  items,
  lookup,
  editable,
  busy,
  onPin,
  onAnswer,
}: {
  items: readonly IdentifiableStagedTransaction[]
  lookup: LookupIndex
  editable: boolean
  busy: boolean
  onPin: PinItems
  onAnswer: AnswerAsk
}) {
  const [filter, setFilter] = useState<VerbFilter>("all")
  const [query, setQuery] = useState("")
  const [limit, setLimit] = useState(FIRST_PAGE)
  const phone = useShellWidth() === "phone"

  // Newest first, as the ledger reads.
  const rows = useMemo<TableRow[]>(
    () =>
      items
        .map((item) => {
          const ledger = ledgerRow(item, lookup)
          return { item, ledger, day: formatDateStamp(ledger.date) }
        })
        .sort((a, b) => b.ledger.date.getTime() - a.ledger.date.getTime()),
    [items, lookup]
  )

  const verbs = VERB_ORDER.filter((verb) =>
    items.some((item) => item.verb === verb)
  )
  const activeFilter =
    filter === "all" || verbs.includes(filter) ? filter : "all"
  const needle = query.trim().toLowerCase()
  const matching = rows.filter(
    (row) =>
      (activeFilter === "all" || row.item.verb === activeFilter) &&
      (needle === "" || searchText(row).includes(needle))
  )
  const shown = matching.slice(0, limit)

  const choicesOf = ({ item }: TableRow): Choice[] => {
    if (!editable) return []
    const pinnable = item.verb !== "delete"
    const askKey = item.ask_key ?? null
    return [
      pinnable && item.kind === "joined_transfer"
        ? {
            label: "Import separately",
            run: () => onPin([item.id], "apart"),
          }
        : null,
      // A row offers what it is not already set to do.
      pinnable && item.verb !== "skip"
        ? { label: "Skip", run: () => onPin([item.id], "skip") }
        : null,
      pinnable && item.verb !== "add"
        ? { label: "Add", run: () => onPin([item.id], "add") }
        : null,
      pinnable && item.verb_locked
        ? { label: "Undo choice", run: () => onPin([item.id], "auto") }
        : null,
      item.verb === "delete" && askKey !== null
        ? {
            label: "Keep",
            run: () => onAnswer(askKey, notOnStatementAnswer("keep")),
          }
        : null,
    ].filter((choice) => choice !== null)
  }

  const badgesOf = ({ item }: TableRow): ReactNode[] => {
    const badges: ReactNode[] = []
    // A row to add is the import's ordinary row and goes unsaid; the others are named.
    if (item.verb !== "add") {
      badges.push(
        <span
          key="verb"
          data-slot="badge"
          data-variant={item.verb === "delete" ? "destructive" : "outline"}
        >
          {VERB_LABEL[item.verb]}
        </span>
      )
    }
    if (editable && item.verb_locked) {
      badges.push(
        <span key="choice" data-slot="badge" data-variant="secondary">
          Your choice
        </span>
      )
    }
    if (item.near_miss_candidates.length > 0) {
      badges.push(
        <span key="duplicate" data-slot="badge" data-variant="outline">
          Possible duplicate
        </span>
      )
    }
    if (editable && isUndecidedStart(item)) {
      badges.push(
        <span key="decision" data-slot="badge" data-variant="outline">
          Needs a decision
        </span>
      )
    }
    return badges
  }

  const describe = (row: TableRow): ReactNode => {
    const { item, ledger } = row
    const notes = [
      ledger.category?.name,
      ledger.description.detail,
      KIND_LABEL[item.kind],
      item.parts.length > 0
        ? `Groups ${countOf(item.parts.length, "transaction")} into one`
        : null,
      // On a phone the account has no column of its own.
      phone ? ledger.accounts.map(accountLabel).join(" to ") : null,
    ].filter(Boolean)
    const refusal =
      item.amend_refusal === null || item.amend_refusal === undefined
        ? null
        : AMEND_REFUSAL_NOTE[item.amend_refusal]
    const badges = badgesOf(row)
    return (
      <div data-slot="ledger-description">
        <span data-slot="ledger-lead">
          <RowIcon row={ledger} />
        </span>
        <Stack gap={0}>
          <span
            data-slot="import-row-title"
            data-skipped={item.verb === "skip" ? "" : undefined}
          >
            {ledger.description.primary}
            {badges}
          </span>
          {notes.length === 0 ? null : (
            <span data-slot="cell-note">{notes.join(" · ")}</span>
          )}
          {refusal === null ? null : (
            <span data-slot="import-refusal">{refusal}</span>
          )}
        </Stack>
      </div>
    )
  }

  const columns: DataTableColumn<TableRow>[] = [
    {
      id: "description",
      header: "Description",
      rowHeader: true,
      cell: describe,
    },
    {
      id: "account",
      header: "Account",
      showFrom: "stacked",
      cell: ({ ledger }) => <AccountCell ledger={ledger} />,
    },
    {
      id: "amount",
      header: "Amount",
      numeric: true,
      cell: ({ ledger, item }) => (
        <AmountStack row={ledger} quiet={item.verb === "skip"} bothSides />
      ),
    },
    ...(editable
      ? [
          {
            id: "choices",
            header: <span data-slot="visually-hidden">Choices</span>,
            cell: (row: TableRow) => {
              const choices = choicesOf(row)
              if (choices.length === 0) return null
              return (
                <Menu>
                  <MenuTrigger
                    data-variant="ghost"
                    data-size="icon-sm"
                    aria-label={`Choices for ${row.ledger.description.primary} on ${row.day}`}
                    disabled={busy}
                  >
                    <EllipsisIcon aria-hidden="true" />
                  </MenuTrigger>
                  <MenuContent align="end" sideOffset={4}>
                    {choices.map((choice) => (
                      <MenuItem key={choice.label} onSelect={choice.run}>
                        {choice.label}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
              )
            },
          },
        ]
      : []),
  ]

  return (
    <Section id={TRANSACTIONS_ID} title="Transactions">
      {verbs.length > 1 || rows.length > SEARCH_FROM ? (
        <div data-slot="ledger-toolbar">
          {rows.length > SEARCH_FROM ? (
            <div data-slot="ledger-search">
              <Input
                type="search"
                aria-label="Search transactions"
                placeholder="Search transactions"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setLimit(FIRST_PAGE)
                }}
              />
            </div>
          ) : null}
          {verbs.length > 1 ? (
            <div data-slot="ledger-filters">
              <SegmentedControl<VerbFilter>
                aria-label="Show transactions"
                value={activeFilter}
                onValueChange={(next) => {
                  if (next === null) return
                  setFilter(next)
                  setLimit(FIRST_PAGE)
                }}
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="all">All</SegmentedControlItem>
                {verbs.map((verb) => (
                  <SegmentedControlItem key={verb} value={verb}>
                    {VERB_LABEL[verb]}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
          ) : null}
        </div>
      ) : null}
      {shown.length === 0 ? (
        <p data-slot="cell-muted">No transactions match.</p>
      ) : (
        <div data-slot="ledger-table">
          <DataTable<TableRow>
            caption="Transactions"
            columns={columns}
            rows={shown}
            rowKey={(row) => row.item.id}
            band={(row, previous) =>
              previous?.day === row.day ? null : <span>{row.day}</span>
            }
          />
        </div>
      )}
      {matching.length > FIRST_PAGE ? (
        <div data-slot="ledger-footer">
          <p>
            {shown.length < matching.length
              ? `${formatCount(shown.length)} of ${countOf(matching.length, "transaction")}`
              : countOf(matching.length, "transaction")}
          </p>
          {shown.length < matching.length ? (
            <Button
              data-size="sm"
              onClick={() => {
                setLimit((current) => current + NEXT_PAGE)
              }}
            >
              Show more
            </Button>
          ) : null}
        </div>
      ) : null}
    </Section>
  )
}
