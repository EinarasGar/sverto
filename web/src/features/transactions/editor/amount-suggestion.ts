import { useQuery } from "@tanstack/react-query"

import type { RatePoint } from "@/features/assets/api"
import {
  assetConvertedRatesQueryOptions,
  assetQuoteQueryOptions,
} from "@/features/assets/api"
import type { PortfolioRange } from "@/lib/query"

import type { EditorDraft, EditorSlotKey } from "./draft"
import { isBlankAmount, magnitudeOf, setSlot } from "./draft"
import type { EditorTypeView } from "./layout"
import { moneyText } from "./money"

const DAY_SECONDS = 86_400
const CASH_DECIMALS = 2
const UNIT_DECIMALS = 6

// The amount a buy or sell leaves empty, worked out from the other amount and the asset's
// price on the transaction's date. It is saved as shown unless the person types over it.
export interface AmountSuggestion {
  readonly slot: EditorSlotKey
  readonly amountText: string
  // The day the price is from; null for the latest price.
  readonly pricedOn: Date | null
}

function rounded(value: number, decimals: number): number {
  const scale = 10 ** decimals
  return Math.round(value * scale) / scale
}

// The shortest range that reaches back to the date, since shorter ranges have finer points.
export function rangeReaching(daysAgo: number): PortfolioRange {
  if (daysAgo <= 6) return "1w"
  if (daysAgo <= 29) return "1m"
  if (daysAgo <= 89) return "3m"
  if (daysAgo <= 179) return "6m"
  if (daysAgo <= 364) return "1y"
  return "all"
}

export function lastPointBy(
  points: readonly RatePoint[],
  endOfDay: Date
): RatePoint | null {
  let found: RatePoint | null = null
  for (const point of points) {
    if (point.date > endOfDay) continue
    if (found === null || point.date > found.date) found = point
  }
  return found
}

export function suggestedAmount(input: {
  units: number | null
  cash: number | null
  price: number
}): { side: "units" | "cash"; value: number } | null {
  const { units, cash, price } = input
  if (!(price > 0)) return null
  if (units !== null && units > 0 && cash === null) {
    const value = rounded(units * price, CASH_DECIMALS)
    return value > 0 ? { side: "cash", value } : null
  }
  if (cash !== null && cash > 0 && units === null) {
    const value = rounded(cash / price, UNIT_DECIMALS)
    return value > 0 ? { side: "units", value } : null
  }
  return null
}

export function useAmountSuggestion(
  view: EditorTypeView | null,
  draft: EditorDraft,
  now: Date = new Date()
): AmountSuggestion | null {
  const unitSlots =
    view?.slots.filter((slot) => slot.shape.amountKind === "units") ?? []
  const cashSlots =
    view?.slots.filter((slot) => slot.shape.amountKind === "cash") ?? []
  const [unitSlot] = unitSlots
  const [cashSlot] = cashSlots
  const paired =
    unitSlots.length === 1 && cashSlots.length === 1 && draft.date !== null
  const units =
    paired && unitSlot !== undefined ? draft.slots[unitSlot.key] : null
  const cash =
    paired && cashSlot !== undefined ? draft.slots[cashSlot.key] : null

  const assetId = units?.assetId ?? null
  const currencyId = cash?.assetId ?? null
  const oneBlank =
    units !== null &&
    cash !== null &&
    isBlankAmount(units) !== isBlankAmount(cash)
  const wanted =
    oneBlank && assetId !== null && currencyId !== null && draft.date !== null

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const date = draft.date ?? 0
  const daysAgo = Math.floor((today.getTime() / 1000 - date) / DAY_SECONDS) + 1
  const isPast = date < today.getTime() / 1000

  // A hint that fails to load is no reason to interrupt the form.
  const quiet = { suppressGlobalError: true }
  const latest = useQuery({
    ...assetQuoteQueryOptions(assetId ?? 0, currencyId ?? 0),
    enabled: wanted && !isPast,
    meta: quiet,
  })
  const history = useQuery({
    ...assetConvertedRatesQueryOptions(
      assetId ?? 0,
      currencyId ?? 0,
      rangeReaching(daysAgo)
    ),
    enabled: wanted && isPast,
    meta: quiet,
  })

  if (!wanted || unitSlot === undefined || cashSlot === undefined) return null
  if (units === null || cash === null) return null

  const point = isPast
    ? lastPointBy(history.data ?? [], new Date((date + DAY_SECONDS) * 1000 - 1))
    : null
  const price = isPast ? point?.rate : latest.data?.rate
  if (price === undefined) return null

  const suggested = suggestedAmount({
    units: isBlankAmount(units) ? null : magnitudeOf(units),
    cash: isBlankAmount(cash) ? null : magnitudeOf(cash),
    price,
  })
  if (suggested === null) return null
  return {
    slot: suggested.side === "units" ? unitSlot.key : cashSlot.key,
    amountText: moneyText(suggested.value),
    pricedOn: point?.date ?? null,
  }
}

export function withSuggestion(
  draft: EditorDraft,
  suggestion: AmountSuggestion | null
): EditorDraft {
  if (suggestion === null) return draft
  if (!isBlankAmount(draft.slots[suggestion.slot])) return draft
  return setSlot(draft, suggestion.slot, { amountText: suggestion.amountText })
}
