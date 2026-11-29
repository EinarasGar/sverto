import { Button } from "@ui-sdk/react/button"

import type {
  IdentifiableStagedTransaction,
  ImportNearMissCandidate,
} from "@/api"
import { Figure } from "@/components/figure"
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
import { nativeAmount, nativeFigureProps } from "@/features/transactions/api"
import { AmountStack } from "@/features/transactions/explore/amount-stack"
import { RowIcon } from "@/features/transactions/explore/row-icon"
import { accountLabel } from "@/lib/domain/refs"
import { countOf, formatDateStamp } from "@/lib/format"

import {
  DUPLICATES_ID,
  ledgerRow,
  signedQuantity,
  type PinItems,
} from "./changes"
import { NamedAccount } from "./import-transactions"

// The row read from the statement, then the ledger transactions it may already be.
type DuplicateRow =
  | {
      readonly kind: "statement"
      readonly item: IdentifiableStagedTransaction
      readonly ledger: LedgerTransactionRow
    }
  | {
      readonly kind: "candidate"
      readonly item: IdentifiableStagedTransaction
      readonly candidate: ImportNearMissCandidate
    }

function candidateNote(candidate: ImportNearMissCandidate): string | null {
  if (candidate.parts.length > 0) {
    return `${countOf(candidate.parts.length, "transaction")} add up to it; choosing it groups them into one.`
  }
  if (!candidate.in_ledger) return "Another file in this import"
  if (candidate.leaves_movement_unrecorded) {
    return "Covers only part of this row. The rest will not be recorded."
  }
  return candidate.amend ? "Takes the statement's amount" : null
}

function Quantity({
  quantity,
  assetId,
  lookup,
}: {
  quantity: string
  assetId: number
  lookup: LookupIndex
}) {
  const asset = lookup.assets.get(assetId)
  return asset === undefined ? (
    <span>{signedQuantity(quantity)}</span>
  ) : (
    <Figure
      {...nativeFigureProps(nativeAmount(Number(quantity), asset))}
      sign="always"
    />
  )
}

export function ImportDuplicates({
  items,
  lookup,
  editable,
  busy,
  onPin,
}: {
  items: readonly IdentifiableStagedTransaction[]
  lookup: LookupIndex
  editable: boolean
  busy: boolean
  onPin: PinItems
}) {
  const phone = useShellWidth() === "phone"
  if (items.length === 0) return null

  const rows: DuplicateRow[] = items.map((item) => ({
    kind: "statement",
    item,
    ledger: ledgerRow(item, lookup),
  }))

  const subjectOf = (ledger: LedgerTransactionRow) =>
    `${ledger.description.primary} on ${formatDateStamp(ledger.date)}`

  const accountOf = (row: DuplicateRow) =>
    row.kind === "statement"
      ? (row.ledger.account ?? row.ledger.accounts[0])
      : row.candidate.account_id == null
        ? undefined
        : lookup.accounts.get(row.candidate.account_id)

  const decide = (row: DuplicateRow) =>
    row.kind === "statement" ? (
      <Button
        data-size="sm"
        aria-label={`Add ${subjectOf(row.ledger)} as a new transaction`}
        disabled={busy}
        focusableWhenDisabled
        onClick={() => onPin([row.item.id], "add")}
      >
        Add as new
      </Button>
    ) : (
      <Button
        data-size="sm"
        aria-label={`Same transaction as ${row.candidate.description ?? "this one"} on ${formatDateStamp(row.candidate.date)}`}
        disabled={busy}
        focusableWhenDisabled
        onClick={() => onPin([row.item.id], "skip", row.candidate.id)}
      >
        Same transaction
      </Button>
    )

  // Where the row is from, then, on a phone, the account its column has no room for.
  const whereOf = (row: DuplicateRow, where: string) => {
    const account = phone ? accountOf(row) : undefined
    return [
      formatDateStamp(
        row.kind === "statement" ? row.ledger.date : row.candidate.date
      ),
      where,
      account === undefined ? null : accountLabel(account),
    ]
      .filter(Boolean)
      .join(" · ")
  }

  const describe = (row: DuplicateRow) => {
    const decision =
      phone && editable ? (
        <span data-slot="import-inline-decision">{decide(row)}</span>
      ) : null
    if (row.kind === "statement") {
      return (
        <div data-slot="ledger-description">
          <span data-slot="ledger-lead">
            <RowIcon row={row.ledger} />
          </span>
          <Stack gap={0}>
            <span>{row.ledger.description.primary}</span>
            <span data-slot="cell-note">
              {whereOf(row, "On the statement")}
            </span>
            {decision}
          </Stack>
        </div>
      )
    }
    const { candidate } = row
    const note = candidateNote(candidate)
    return (
      <Stack gap={0}>
        <span>{candidate.description ?? "No description"}</span>
        <span data-slot="cell-note">
          {whereOf(
            row,
            candidate.in_ledger ? "In your ledger" : "In this import"
          )}
        </span>
        {note === null ? null : <span data-slot="cell-note">{note}</span>}
        {candidate.parts.map((part) => (
          <span key={part.id} data-slot="cell-note">
            {[formatDateStamp(part.date), part.description]
              .filter(Boolean)
              .join(" · ")}{" "}
            <Quantity
              quantity={part.quantity}
              assetId={candidate.asset_id}
              lookup={lookup}
            />
          </span>
        ))}
        {decision}
      </Stack>
    )
  }

  const columns: DataTableColumn<DuplicateRow>[] = [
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
      cell: (row) => {
        const account = accountOf(row)
        return account === undefined ? null : <NamedAccount account={account} />
      },
    },
    {
      id: "amount",
      header: "Amount",
      numeric: true,
      cell: (row) =>
        row.kind === "statement" ? (
          <AmountStack row={row.ledger} bothSides />
        ) : (
          <Quantity
            quantity={row.candidate.quantity}
            assetId={row.candidate.asset_id}
            lookup={lookup}
          />
        ),
    },
    ...(editable && !phone
      ? [
          {
            id: "decision",
            header: <span data-slot="visually-hidden">Decision</span>,
            cell: decide,
          },
        ]
      : []),
  ]

  return (
    <Section
      id={DUPLICATES_ID}
      title="Possible duplicates"
      description="A row on the statement that may already be in your ledger."
    >
      <div data-slot="ledger-table">
        <DataTable<DuplicateRow>
          caption="Possible duplicates"
          columns={columns}
          rows={rows}
          rowKey={(row) =>
            row.kind === "statement"
              ? row.item.id
              : `${row.item.id}/${row.candidate.id}`
          }
          childRows={(row) =>
            row.kind === "statement"
              ? row.item.near_miss_candidates.map((candidate) => ({
                  kind: "candidate" as const,
                  item: row.item,
                  candidate,
                }))
              : undefined
          }
        />
      </div>
    </Section>
  )
}
