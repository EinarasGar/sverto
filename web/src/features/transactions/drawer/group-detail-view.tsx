import { Button } from "@ui-sdk/react/button"
import { XIcon } from "lucide-react"

import type { Category } from "@/lib/domain/refs"
import { accountLabel } from "@/lib/domain/refs"
import { formatDateStamp } from "@/lib/format"
import type { TransactionId } from "@/lib/query"
import { Figure } from "@/components/figure"
import type { DataTableColumn, DescriptionItem } from "@/components/primitives"
import { DataTable, DescriptionList, Row, Stack } from "@/components/primitives"

import type { LedgerGroupRow, LedgerTransactionRow } from "../api"
import { nativeFigureProps } from "../api"

function GroupFacts({
  group,
  categoryName,
  onMarkReviewed,
  isMarkingReviewed,
}: {
  group: LedgerGroupRow
  categoryName: (category: Category) => string
  onMarkReviewed: () => void
  isMarkingReviewed: boolean
}) {
  const unreviewed = group.children.filter((child) => child.isUnreviewed).length
  const items: DescriptionItem[] = [
    {
      id: "total",
      term: "Total",
      details: (
        <div data-slot="detail-value">
          {group.amountsByAsset.map((amount) => (
            <Figure
              key={String(amount.asset.assetId)}
              {...nativeFigureProps(amount)}
              sign="always"
            />
          ))}
        </div>
      ),
    },
    {
      id: "category",
      term: "Category",
      details: group.category === null ? "None" : categoryName(group.category),
    },
    {
      id: "accounts",
      term: "Accounts",
      details: group.accounts
        .map((account) => accountLabel(account))
        .join(", "),
    },
  ]
  if (unreviewed > 0) {
    items.push({
      id: "status",
      term: "Status",
      details: (
        <Row gap={2} align="center" wrap>
          <span data-slot="badge" data-variant="outline">
            {`${String(unreviewed)} of ${String(group.childCount)} unreviewed`}
          </span>
          <Button
            data-size="xs"
            disabled={isMarkingReviewed}
            onClick={onMarkReviewed}
          >
            Mark reviewed
          </Button>
        </Row>
      ),
    })
  }
  return <DescriptionList items={items} />
}

export function GroupDetail({
  group,
  categoryName,
  onOpenChild,
  onRemoveChild,
  isWriting,
  onMarkReviewed,
  isMarkingReviewed,
}: {
  group: LedgerGroupRow
  categoryName: (category: Category) => string
  onOpenChild?: (transactionId: TransactionId) => void
  onRemoveChild?: (child: LedgerTransactionRow) => void
  isWriting: boolean
  onMarkReviewed: () => void
  isMarkingReviewed: boolean
}) {
  const columns: DataTableColumn<LedgerTransactionRow>[] = [
    {
      id: "transaction",
      header: "Transaction",
      rowHeader: true,
      cell: (child) => (
        <Stack gap={0}>
          <span>{child.description.primary}</span>
          <span data-slot="cell-note">{formatDateStamp(child.date)}</span>
        </Stack>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      numeric: true,
      cell: (child) =>
        child.primaryAmount === null ? (
          <Figure value={null} />
        ) : (
          <Figure
            {...nativeFigureProps(child.primaryAmount)}
            intent={child.figureIntent}
          />
        ),
    },
  ]

  if (onRemoveChild !== undefined) {
    columns.push({
      id: "remove",
      header: <span data-slot="visually-hidden">Actions</span>,
      cell: (child) => (
        <Button
          data-variant="ghost"
          data-size="icon-sm"
          disabled={isWriting}
          onClick={() => {
            onRemoveChild(child)
          }}
        >
          <XIcon aria-hidden="true" />
          <span data-slot="visually-hidden">
            Remove {child.description.primary} from group
          </span>
        </Button>
      ),
    })
  }

  return (
    <Stack gap={6}>
      <GroupFacts
        group={group}
        categoryName={categoryName}
        onMarkReviewed={onMarkReviewed}
        isMarkingReviewed={isMarkingReviewed}
      />
      <DataTable<LedgerTransactionRow>
        caption="Transactions in this group"
        columns={columns}
        rows={group.children}
        rowKey={(child) => child.rowId}
        {...(onOpenChild === undefined
          ? {}
          : {
              onRowActivate: (child: LedgerTransactionRow) => {
                onOpenChild(child.transactionId)
              },
            })}
      />
    </Stack>
  )
}
