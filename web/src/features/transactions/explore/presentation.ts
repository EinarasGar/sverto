import type { LedgerQueryPlan, LedgerRow, LedgerTransactionRow } from "../api"
import { isGroupRow } from "../api"

type LedgerEmptyState = "rows" | "no-data" | "filtered"

export function ledgerEmptyState(
  isEmpty: boolean,
  plan: Pick<LedgerQueryPlan, "appliedTokens">
): LedgerEmptyState {
  if (!isEmpty) return "rows"
  return plan.appliedTokens.length > 0 ? "filtered" : "no-data"
}

export const DAY_NET_FIGURE_LIMIT = 2

// A move of one asset between two of the user's own accounts.
export function isOwnTransfer(row: LedgerRow): row is LedgerTransactionRow {
  return (
    !isGroupRow(row) &&
    (row.type === "cash_balance_transfer" ||
      row.type === "asset_balance_transfer")
  )
}
