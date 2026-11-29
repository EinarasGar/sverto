import { Figure } from "@/components/figure"
import { Stack } from "@/components/primitives"

import type { LedgerRow } from "../api"
import { counterAmount, isGroupRow, nativeFigureProps } from "../api"

import { DAY_NET_FIGURE_LIMIT, isOwnTransfer } from "./presentation"

export function MoreFigures({ total }: { total: number }) {
  const hidden = total - DAY_NET_FIGURE_LIMIT
  return hidden > 0 ? <span>+{hidden} more</span> : null
}

// `quiet` draws the amounts in muted text, for a row that changes nothing the user has.
// `bothSides` adds what was exchanged for the amount under it, so a buy reads as cash out
// and units in. `scopedAccountId` is the one account the list is showing: a transfer is
// then drawn as what it did to that account, signed.
export function AmountStack({
  row,
  quiet = false,
  bothSides = false,
  scopedAccountId,
}: {
  row: LedgerRow
  quiet?: boolean
  bothSides?: boolean
  scopedAccountId?: string | undefined
}) {
  const ownLeg =
    scopedAccountId === undefined || isGroupRow(row) || !isOwnTransfer(row)
      ? undefined
      : row.legs.find((leg) => leg.account.accountId === scopedAccountId)
  if (ownLeg !== undefined) {
    return <Figure {...nativeFigureProps(ownLeg.amount)} sign="always" />
  }

  const counter = bothSides && !isGroupRow(row) ? counterAmount(row) : null
  if (!isGroupRow(row) && row.primaryAmount !== null && counter !== null) {
    const exchange = (
      <Stack gap={0} align="end">
        <Figure {...nativeFigureProps(row.primaryAmount)} sign="always" />
        <span data-slot="cell-note">
          <Figure {...nativeFigureProps(counter)} sign="always" />
        </span>
      </Stack>
    )
    return quiet ? <div data-slot="cell-muted">{exchange}</div> : exchange
  }

  const amounts = isGroupRow(row)
    ? row.amountsByAsset
    : row.primaryAmount === null
      ? []
      : [row.primaryAmount]
  if (amounts.length === 0) return <Figure value={null} />
  const figures = (
    <Stack gap={1} align="end">
      {amounts.slice(0, DAY_NET_FIGURE_LIMIT).map((amount) => (
        <Figure
          key={amount.asset.assetId}
          {...nativeFigureProps(amount)}
          intent={row.figureIntent}
        />
      ))}
      <MoreFigures total={amounts.length} />
    </Stack>
  )
  return quiet ? <div data-slot="cell-muted">{figures}</div> : figures
}
