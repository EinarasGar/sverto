import { useMemo, useRef, type ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"
import { ArrowRightIcon, ChevronRightIcon } from "lucide-react"

import { useShellWidth } from "@/components/layout/breakpoints"
import { Figure } from "@/components/figure"
import {
  DataTable,
  Row,
  Stack,
  useLoadMoreSentinel,
  type DataTableColumn,
  type DataTableSelection,
} from "@/components/primitives"
import type { AccountRef, Category } from "@/lib/domain/refs"
import { accountLabel } from "@/lib/domain/refs"
import {
  countOf,
  formatCount,
  formatDateStamp,
  formatDayLabel,
  formatFigure,
  formatMoney,
} from "@/lib/format"
import type { TransactionGroupId, TransactionId } from "@/lib/query"

import type {
  LedgerDay,
  LedgerGroupRow,
  LedgerRow,
  LedgerTransactionRow,
} from "../api"
import {
  counterAmount,
  isGroupRow,
  nativeFigureProps,
  sumByAsset,
  unitPriceOf,
} from "../api"

import { AccountMark } from "./account-mark"
import { AmountStack, MoreFigures } from "./amount-stack"
import { DAY_NET_FIGURE_LIMIT, isOwnTransfer } from "./presentation"
import { RowIcon } from "./row-icon"
import type { LedgerSelection } from "./selection"

type TableRow =
  | { readonly kind: "row"; readonly row: LedgerRow; readonly band: LedgerDay }
  | {
      readonly kind: "child"
      readonly row: LedgerTransactionRow
      readonly parent: LedgerGroupRow
    }

function tableRowKey(item: TableRow): string {
  return item.kind === "row"
    ? item.row.rowId
    : `${item.parent.rowId}/${item.row.rowId}`
}

function leadAccount(row: LedgerRow): AccountRef | undefined {
  return (isGroupRow(row) ? null : row.account) ?? row.accounts[0]
}

function accountText(row: LedgerRow): string {
  const lead = leadAccount(row)
  if (lead === undefined) return ""
  const others = row.accounts.filter(
    (account) => account.accountId !== lead.accountId
  ).length
  return others === 0
    ? accountLabel(lead)
    : `${accountLabel(lead)} +${String(others)}`
}

function NamedAccount({
  account,
  label,
}: {
  account: AccountRef
  label: string
}) {
  return (
    <span data-slot="ledger-account">
      <AccountMark account={account} />
      {label}
    </span>
  )
}

// Where the money sits. A move between two of the user's accounts names both ends, and
// breaks before the arrow when the column is too narrow for one line.
function AccountCell({ row }: { row: LedgerRow }) {
  const from = isOwnTransfer(row)
    ? row.legs.find((leg) => leg.placement !== "incoming")
    : undefined
  const to = isOwnTransfer(row)
    ? row.legs.find((leg) => leg.placement === "incoming")
    : undefined
  if (from !== undefined && to !== undefined) {
    return (
      <span data-slot="ledger-route">
        <NamedAccount
          account={from.account}
          label={accountLabel(from.account)}
        />
        <span data-slot="ledger-route-end">
          <ArrowRightIcon aria-label="to" />
          <NamedAccount account={to.account} label={accountLabel(to.account)} />
        </span>
      </span>
    )
  }
  const lead = leadAccount(row)
  return lead === undefined ? null : (
    <NamedAccount account={lead} label={accountText(row)} />
  )
}

// The amount column shows both sides of an exchange, so the line under its description
// keeps only what that leaves unsaid: the price each unit went for.
function exchangeNote(row: LedgerTransactionRow): string | null {
  if (counterAmount(row) === null) return row.description.detail
  const unitPrice = unitPriceOf(row)
  return unitPrice === null
    ? null
    : `${formatMoney(unitPrice.price, { currency: unitPrice.currency })} per unit`
}

// An amount that does not change what the user has: a move between two of their accounts
// seen from the whole ledger.
function isUncounted(
  row: LedgerRow,
  scopedAccountId: string | undefined
): boolean {
  if (isGroupRow(row)) return false
  return scopedAccountId === undefined && isOwnTransfer(row)
}

// Fees are part of each day's total, so a row that carries one says so.
function feeNote(row: LedgerTransactionRow): string | null {
  const fees = sumByAsset(row.fees.map((fee) => fee.amount))
  if (fees.length === 0) return null
  const amounts = fees.map((fee) => {
    const figure = nativeFigureProps(fee)
    return formatFigure(
      Math.abs(figure.value),
      figure.kind === "money"
        ? { kind: "money", currency: figure.currency }
        : {
            kind: "units",
            ticker: "ticker" in figure ? figure.ticker : figure.text,
          }
    )
  })
  return `${amounts.join(" + ")} ${fees.length > 1 ? "fees" : "fee"}`
}

function statusWord(row: LedgerRow): string | null {
  return row.isUnreviewed ? "Unreviewed" : null
}

function BandLabel({ band }: { band: LedgerDay }) {
  const label = formatDayLabel(band.date)
  const stamp = formatDateStamp(band.date)
  return label === stamp ? (
    <span>{stamp}</span>
  ) : (
    <Row gap={2} align="baseline">
      <span>{label}</span>
      <span data-slot="cell-muted">{stamp}</span>
    </Row>
  )
}

function BandContent({
  band,
  complete,
}: {
  band: LedgerDay
  complete: boolean
}) {
  const totals = complete ? band.netByCurrency : []
  return (
    <Row justify="between" gap={3} wrap>
      <BandLabel band={band} />
      {complete ? (
        <div data-slot="ledger-band-totals">
          <Row gap={3} wrap>
            {totals.slice(0, DAY_NET_FIGURE_LIMIT).map((amount) => (
              <Figure
                key={amount.asset.assetId}
                {...nativeFigureProps(amount)}
                sign="always"
              />
            ))}
            <MoreFigures total={totals.length} />
          </Row>
        </div>
      ) : null}
    </Row>
  )
}

interface LedgerTableProps {
  days: readonly LedgerDay[]
  selection: LedgerSelection | null
  categoryName: (category: Category) => string
  // Left out where the list offers no one-click review.
  onMarkReviewed?: (transactionId: TransactionId) => void
  onOpenTransaction: (transactionId: TransactionId) => void
  onOpenGroup: (groupId: TransactionGroupId) => void
  openId: string | null
  expanded: ReadonlySet<string>
  onToggleExpanded: (rowId: string) => void
  // The oldest day on screen may have more rows than are shown, so its total is held back.
  oldestDayIsPartial: boolean
  // The one account the list shows, if any. A transfer changes that account's balance, so
  // there it is signed and not played down as it is in the whole ledger.
  scopedAccountId: string | undefined
  // For a list that shares the page's width with something else: the category moves
  // under the description at every width.
  compact?: boolean
}

export function LedgerTable({
  days,
  selection,
  categoryName,
  onMarkReviewed,
  onOpenTransaction,
  onOpenGroup,
  openId,
  expanded,
  onToggleExpanded,
  oldestDayIsPartial,
  scopedAccountId,
  compact = false,
}: LedgerTableProps) {
  const width = useShellWidth()
  const hasAccountColumn = width === "tight" || width === "full"
  const hasCategoryColumn = width === "full" && !compact

  const rows = useMemo<TableRow[]>(
    () =>
      days.flatMap((band) =>
        band.rows.map((row) => ({ kind: "row" as const, row, band }))
      ),
    [days]
  )

  const oldestBand = days.at(-1)?.key
  const isComplete = (band: LedgerDay) =>
    !oldestDayIsPartial || band.key !== oldestBand

  const categoryOf = (row: LedgerRow) =>
    row.category === null ? "" : categoryName(row.category)

  // The one-click review sits in its own column, where the table is wide enough to give
  // it one, and only on rows that stand on their own: a group and the rows inside it are
  // reviewed from the group.
  const canMarkReviewed = (item: TableRow): boolean =>
    onMarkReviewed !== undefined &&
    hasCategoryColumn &&
    item.kind === "row" &&
    !isGroupRow(item.row) &&
    item.row.isUnreviewed

  // The line under a description: what the row is made of, then anything the columns on
  // screen do not already say.
  const notesOf = (item: TableRow): string[] => {
    const { row } = item
    const detail =
      isGroupRow(row) || (hasAccountColumn && isOwnTransfer(row))
        ? null
        : exchangeNote(row)
    const status = canMarkReviewed(item) ? null : statusWord(row)
    return [
      isGroupRow(row) ? countOf(row.childCount, "transaction") : null,
      status,
      detail,
      isGroupRow(row) ? null : feeNote(row),
      hasCategoryColumn || !hasAccountColumn ? null : categoryOf(row),
      hasAccountColumn || detail !== null ? null : accountText(row),
    ].filter((part): part is string => part !== null && part !== "")
  }

  const describe = (item: TableRow): ReactNode => {
    const { row } = item
    const group = item.kind === "row" && isGroupRow(row) ? row : null
    const isExpanded = group !== null && expanded.has(group.rowId)
    const notes = notesOf(item)
    return (
      <div data-slot="ledger-description">
        <span
          data-slot="ledger-lead"
          data-unreviewed={row.isUnreviewed ? "" : undefined}
        >
          {group === null ? (
            <RowIcon row={row} />
          ) : (
            <button
              type="button"
              data-slot="row-expander"
              aria-expanded={isExpanded}
              aria-label={`${isExpanded ? "Hide" : "Show"} ${countOf(group.childCount, "transaction")}`}
              onClick={() => {
                onToggleExpanded(group.rowId)
              }}
            >
              <ChevronRightIcon aria-hidden="true" />
            </button>
          )}
        </span>
        <Stack gap={0}>
          <span>
            {row.description.primary}
            {canMarkReviewed(item) ? (
              <span data-slot="visually-hidden"> Unreviewed</span>
            ) : null}
          </span>
          {notes.length === 0 ? null : (
            <span data-slot="cell-note">{notes.join(" · ")}</span>
          )}
        </Stack>
      </div>
    )
  }

  const amount = (item: TableRow): ReactNode => (
    <AmountStack
      row={item.row}
      quiet={isUncounted(item.row, scopedAccountId)}
      bothSides
      scopedAccountId={scopedAccountId}
    />
  )

  const columns: DataTableColumn<TableRow>[] = [
    {
      id: "description",
      header: "Description",
      rowHeader: true,
      cell: describe,
    },
    ...(compact
      ? []
      : [
          {
            id: "category",
            header: "Category",
            showFrom: "full" as const,
            cell: (item: TableRow) => {
              const name = categoryOf(item.row)
              if (name !== "") return name
              return isGroupRow(item.row) ? null : (
                <span data-slot="cell-muted">{item.row.typeName}</span>
              )
            },
          },
        ]),
    {
      id: "account",
      header: "Account",
      showFrom: "tight",
      cell: (item) => <AccountCell row={item.row} />,
    },
    ...(rows.some(canMarkReviewed)
      ? [
          {
            id: "review",
            header: <span data-slot="visually-hidden">Review</span>,
            cell: (item: TableRow) => {
              const { row } = item
              if (!canMarkReviewed(item) || isGroupRow(row)) return null
              return (
                <Button
                  data-size="xs"
                  onClick={(event) => {
                    const tableRow = event.currentTarget.closest("tr")
                    onMarkReviewed?.(row.transactionId)
                    tableRow?.focus()
                  }}
                >
                  Mark reviewed
                </Button>
              )
            },
          },
        ]
      : []),
    {
      id: "amount",
      header: "Amount",
      numeric: true,
      cell: amount,
    },
  ]

  const currentRowKey = useMemo(() => {
    if (openId === null) return null
    for (const item of rows) {
      if (item.row.rowId === openId) return item.row.rowId
      if (!isGroupRow(item.row) || !expanded.has(item.row.rowId)) continue
      const child = item.row.children.find(
        (candidate) => candidate.transactionId === openId
      )
      if (child !== undefined) return `${item.row.rowId}/${child.rowId}`
    }
    return null
  }, [openId, rows, expanded])

  const groupOf = (item: TableRow): LedgerGroupRow | null =>
    item.kind === "row" && isGroupRow(item.row) ? item.row : null

  const tableSelection: DataTableSelection<TableRow> | undefined =
    selection === null
      ? undefined
      : {
          isSelected: (item) => selection.isSelected(item.row.rowId),
          isSelectable: (item) => item.kind === "row",
          onSelectedChange: (items, selected) => {
            selection.setMany(
              items.map((item) => item.row.rowId),
              selected
            )
          },
          rowLabel: (item) => `Select ${item.row.description.primary}`,
        }

  return (
    <div data-slot="ledger-table">
      <DataTable<TableRow>
        caption="Transactions"
        columns={columns}
        rows={rows}
        rowKey={tableRowKey}
        rowLabel={(item) => item.row.description.primary}
        rowExpanded={(item) => {
          const group = groupOf(item)
          return group === null ? undefined : expanded.has(group.rowId)
        }}
        onRowKeyDown={(item, event) => {
          const group = groupOf(item)
          if (group === null) return
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
          if ((event.key === "ArrowRight") === expanded.has(group.rowId)) return
          event.preventDefault()
          onToggleExpanded(group.rowId)
        }}
        currentRowKey={currentRowKey}
        selection={tableSelection}
        onRowActivate={(item) => {
          const group = groupOf(item)
          if (group !== null) {
            onOpenGroup(group.groupId)
            return
          }
          if (!isGroupRow(item.row)) onOpenTransaction(item.row.transactionId)
        }}
        band={(item, previous) =>
          item.kind === "row" &&
          (previous?.kind !== "row" || previous.band.key !== item.band.key) ? (
            <BandContent band={item.band} complete={isComplete(item.band)} />
          ) : null
        }
        childRows={(item) => {
          const group = groupOf(item)
          return group !== null && expanded.has(group.rowId)
            ? group.children.map((child) => ({
                kind: "child" as const,
                row: child,
                parent: group,
              }))
            : undefined
        }}
      />
    </div>
  )
}

export function LedgerFooter({
  loadedCount,
  totalResults,
  hasNextPage,
  isFetchingNextPage,
  loadFailed,
  onLoadMore,
}: {
  loadedCount: number
  totalResults: number | undefined
  hasNextPage: boolean
  isFetchingNextPage: boolean
  loadFailed: boolean
  onLoadMore: () => Promise<void>
}) {
  const button = useRef<HTMLButtonElement>(null)
  // The sentinel presses the button rather than fetching itself, so both paths show the
  // button's own pending state. After a failure only the button retries.
  const sentinel = useLoadMoreSentinel<HTMLSpanElement>({
    enabled: hasNextPage && !isFetchingNextPage && !loadFailed,
    onLoadMore: () => {
      button.current?.click()
    },
  })

  return (
    <div data-slot="ledger-footer">
      <p>
        {hasNextPage && totalResults !== undefined
          ? `${formatCount(loadedCount)} of ${countOf(totalResults, "transaction")}`
          : countOf(loadedCount, "transaction")}
      </p>
      {loadFailed ? (
        <p role="alert">Sverto could not load more transactions.</p>
      ) : null}
      {hasNextPage ? (
        <>
          <Button ref={button} data-size="sm" onClick={onLoadMore}>
            Load more
          </Button>
          <span ref={sentinel} aria-hidden data-slot="load-more-sentinel" />
        </>
      ) : null}
    </div>
  )
}
