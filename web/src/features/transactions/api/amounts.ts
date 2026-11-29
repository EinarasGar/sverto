import type { AssetRef } from "@/lib/domain/refs"
import {
  assetLabel,
  isCurrencyAsset,
  isPhysicalAssetType,
  readableAssetLabel,
} from "@/lib/domain/refs"
import { impliedUnitPrice } from "@/lib/domain/transaction-types"
import type { AssetId } from "@/lib/query"

import type { LedgerTransactionRow, LegDirection, NativeAmount } from "./types"
import { assetUnitsOf, nativeAmount } from "./types"

export function legDirection(amount: number): LegDirection {
  if (amount > 0) return "in"
  if (amount < 0) return "out"
  return "flat"
}

export type NativeFigureProps =
  | {
      readonly value: number
      readonly kind: "money"
      readonly currency: string
    }
  | { readonly value: number; readonly kind: "units"; readonly ticker: string }
  | { readonly value: number; readonly kind: "units"; readonly text: string }

// Money keeps the asset's ticker as its currency, so a native figure is never read as a
// base-currency one.
export function nativeFigureProps(amount: NativeAmount): NativeFigureProps {
  const label = assetLabel(amount.asset)
  const value = assetUnitsOf(amount)
  if (isCurrencyAsset(amount.asset)) {
    return { value, kind: "money", currency: label }
  }
  if (isPhysicalAssetType(amount.asset.assetTypeId)) {
    return { value, kind: "units", text: readableAssetLabel(amount.asset) }
  }
  return { value, kind: "units", ticker: label }
}

export function sumByAsset(
  amounts: readonly NativeAmount[]
): readonly NativeAmount[] {
  const totals = new Map<AssetId, { total: number; asset: AssetRef }>()
  for (const amount of amounts) {
    const existing = totals.get(amount.asset.assetId)
    if (existing === undefined) {
      totals.set(amount.asset.assetId, {
        total: assetUnitsOf(amount),
        asset: amount.asset,
      })
      continue
    }
    existing.total += assetUnitsOf(amount)
  }

  return [...totals.values()]
    .map((entry) => nativeAmount(entry.total, entry.asset))
    .sort((a, b) => Math.abs(assetUnitsOf(b)) - Math.abs(assetUnitsOf(a)))
}

// The other side of an exchange: the units bought for a cash amount, the cash a sale
// brought in, the second asset of a trade. A move of one asset between two accounts has
// no other side.
export function counterAmount(row: LedgerTransactionRow): NativeAmount | null {
  const primary = row.primaryLeg
  if (primary === null) return null
  const counter = row.legs.find(
    (leg) =>
      leg.role === "counter" &&
      leg.amount.asset.assetId !== primary.amount.asset.assetId
  )
  return counter?.amount ?? null
}

export function unitPriceOf(
  row: LedgerTransactionRow
): { price: number; currency: string } | null {
  const units = row.legs.find((leg) => leg.amountKind === "units")
  const cash = row.legs.find((leg) => leg.amountKind === "cash")
  if (units === undefined || cash === undefined) return null
  const price = impliedUnitPrice(
    assetUnitsOf(units.amount),
    assetUnitsOf(cash.amount)
  )
  if (price === null) return null
  return { price, currency: assetLabel(cash.amount.asset) }
}
