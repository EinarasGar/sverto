import type {
  AssetHolding,
  PortfolioLot,
  PortfolioOverviewView,
} from "@/features/portfolio/api"
import { accountLabel } from "@/lib/domain/refs"

export interface LotRow {
  key: string
  lot: PortfolioLot
  accountLabel: string
}

export function buildLotRows(
  holding: AssetHolding,
  overview: PortfolioOverviewView
): LotRow[] {
  return holding.lots.map((lot, index) => {
    const account = overview.lookups.accountsById[lot.accountId] ?? null
    return {
      key: `${lot.accountId}:${String(lot.addedAt)}:${String(index)}`,
      lot,
      accountLabel:
        account === null ? "Unknown account" : accountLabel(account),
    }
  })
}
