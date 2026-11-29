import type { TransactionId } from "@/lib/query"

import type { LedgerDay, LedgerTransactionRow } from "../api"
import { isGroupRow } from "../api"

// Render order, not load order: a collapsed group's children are off screen, so stepping the
// drawer must not walk through them.
export function visibleTransactionIds(
  days: readonly LedgerDay[],
  expanded: ReadonlySet<string>
): TransactionId[] {
  const ids: TransactionId[] = []
  for (const day of days) {
    for (const row of day.rows) {
      if (!isGroupRow(row)) {
        ids.push(row.transactionId)
        continue
      }
      if (!expanded.has(row.rowId)) continue
      for (const child of row.children) ids.push(child.transactionId)
    }
  }
  return ids
}

export function transactionRowIndex(
  days: readonly LedgerDay[]
): Record<TransactionId, LedgerTransactionRow> {
  const index: Record<TransactionId, LedgerTransactionRow> = {}
  for (const day of days) {
    for (const row of day.rows) {
      if (!isGroupRow(row)) {
        index[row.transactionId] = row
        continue
      }
      for (const child of row.children) index[child.transactionId] = child
    }
  }
  return index
}
