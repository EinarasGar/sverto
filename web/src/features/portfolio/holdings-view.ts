import type { PortfolioHoldingRow } from "./holdings"
import { hasLifetimeGain } from "./holdings"

export type HoldingsSortKey = "asset" | "value" | "gain" | "return"

export type SortDirection = "asc" | "desc"

export interface HoldingsSort {
  key: HoldingsSortKey
  direction: SortDirection
}

// One URL value per column and direction, so a sort is a single search-state write.
export const HOLDINGS_SORTS = [
  "value-desc",
  "value-asc",
  "gain-desc",
  "gain-asc",
  "return-desc",
  "return-asc",
  "asset-asc",
  "asset-desc",
] as const

type HoldingsSortToken = (typeof HOLDINGS_SORTS)[number]

const DEFAULT_SORT: HoldingsSortToken = "value-desc"

const FIRST_DIRECTION: Record<HoldingsSortKey, SortDirection> = {
  asset: "asc",
  value: "desc",
  gain: "desc",
  return: "desc",
}

export function readSort(raw: string | undefined): HoldingsSort {
  const token = HOLDINGS_SORTS.find((option) => option === raw) ?? DEFAULT_SORT
  const [key, direction] = token.split("-") as [HoldingsSortKey, SortDirection]
  return { key, direction }
}

export function writeSort(sort: HoldingsSort): string | undefined {
  const token = `${sort.key}-${sort.direction}`
  return token === DEFAULT_SORT ? undefined : token
}

// A header picks its column's natural direction first and flips it on the second click.
export function nextSort(
  current: HoldingsSort,
  key: HoldingsSortKey
): HoldingsSort {
  if (current.key !== key) return { key, direction: FIRST_DIRECTION[key] }
  return { key, direction: current.direction === "asc" ? "desc" : "asc" }
}

export function holdingGain(holding: PortfolioHoldingRow): number | null {
  return hasLifetimeGain(holding)
    ? (holding.lifetime?.totalGains ?? null)
    : null
}

export function holdingReturn(holding: PortfolioHoldingRow): number | null {
  return hasLifetimeGain(holding)
    ? (holding.lifetime?.returnRatio ?? null)
    : null
}

function compareNullable(
  a: number | null,
  b: number | null,
  direction: SortDirection
): number {
  if (a === null) return b === null ? 0 : 1
  if (b === null) return -1
  return direction === "asc" ? a - b : b - a
}

export function sortHoldings(
  rows: readonly PortfolioHoldingRow[],
  sort: HoldingsSort
): PortfolioHoldingRow[] {
  const byLabel = (a: PortfolioHoldingRow, b: PortfolioHoldingRow) =>
    a.label.localeCompare(b.label)
  return [...rows].sort((a, b) => {
    if (a.hidden !== b.hidden) return a.hidden ? 1 : -1
    if (sort.key === "asset") {
      return sort.direction === "asc" ? byLabel(a, b) : byLabel(b, a)
    }
    const pick = (row: PortfolioHoldingRow) =>
      sort.key === "value"
        ? row.value
        : sort.key === "gain"
          ? holdingGain(row)
          : holdingReturn(row)
    return compareNullable(pick(a), pick(b), sort.direction) || byLabel(a, b)
  })
}

export function shareOf(value: number | null, total: number): number | null {
  return value === null || total <= 0 ? null : value / total
}
