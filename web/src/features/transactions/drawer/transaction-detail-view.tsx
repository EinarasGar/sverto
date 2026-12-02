import { Button } from "@ui-sdk/react/button"

import type { Category } from "@/lib/domain/refs"
import { accountLabel } from "@/lib/domain/refs"
import {
  COUNTERPARTY_LABELS,
  counterpartySide,
} from "@/lib/domain/transaction-types"
import { Figure } from "@/components/figure"
import type { DescriptionItem } from "@/components/primitives"
import { DescriptionList, Row } from "@/components/primitives"

import type { LedgerTransactionRow, NativeAmount } from "../api"
import {
  counterpartyOf,
  feeTypeLabel,
  nativeFigureProps,
  unitPriceOf,
} from "../api"

function AmountOnAccount({
  amount,
  account,
}: {
  amount: NativeAmount
  account: string
}) {
  return (
    <div data-slot="detail-value">
      <Figure {...nativeFigureProps(amount)} sign="always" />
      <span data-slot="cell-note">{account}</span>
    </div>
  )
}

export function TransactionDetailList({
  row,
  categoryName,
  groupLabel,
  onMarkReviewed,
  isMarkingReviewed,
}: {
  row: LedgerTransactionRow
  categoryName: (category: Category) => string
  groupLabel: string | null
  onMarkReviewed: () => void
  isMarkingReviewed: boolean
}) {
  const items: DescriptionItem[] = []

  if (row.isUnreviewed) {
    items.push({
      id: "status",
      term: "Status",
      details: (
        <Row gap={2} align="center" wrap>
          <span data-slot="badge" data-variant="outline">
            Unreviewed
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

  const legs = [...row.legs].sort(
    (a, b) =>
      Number(a.placement === "incoming") - Number(b.placement === "incoming")
  )
  for (const leg of legs) {
    items.push({
      id: `leg-${String(leg.entryId)}`,
      term: leg.label,
      details: (
        <AmountOnAccount
          amount={leg.amount}
          account={accountLabel(leg.account)}
        />
      ),
    })
  }

  const counterparty = counterpartyOf(row.raw)
  const side = counterpartySide(row.type)
  if (counterparty !== null && side !== null) {
    items.push({
      id: "counterparty",
      term: COUNTERPARTY_LABELS[side],
      details: counterparty,
    })
  }

  for (const fee of row.fees) {
    items.push({
      id: `fee-${String(fee.entryId)}`,
      term: feeTypeLabel(fee.feeType),
      details: (
        <AmountOnAccount
          amount={fee.amount}
          account={accountLabel(fee.account)}
        />
      ),
    })
  }

  const unitPrice = unitPriceOf(row)
  if (unitPrice !== null) {
    items.push({
      id: "unit-price",
      term: "Unit price",
      details: <Figure value={unitPrice.price} currency={unitPrice.currency} />,
    })
  }

  if (row.categorySupported) {
    items.push({
      id: "category",
      term: "Category",
      details: row.category === null ? "None" : categoryName(row.category),
    })
  }

  if (row.groupId !== null && groupLabel !== null) {
    items.push({ id: "group", term: "Group", details: groupLabel })
  }

  return <DescriptionList items={items} />
}
