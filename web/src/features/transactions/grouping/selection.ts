import type { LedgerGroupRow, LedgerRow, LedgerTransactionRow } from "../api"
import { isGroupRow } from "../api"

export type GroupingAction =
  | { readonly kind: "none" }
  | {
      readonly kind: "create"
      readonly label: string
      readonly members: readonly LedgerTransactionRow[]
    }
  | {
      readonly kind: "add"
      readonly label: string
      readonly group: LedgerGroupRow
      readonly members: readonly LedgerTransactionRow[]
    }

// Only top-level rows can be selected, so every selected transaction is ungrouped, which is
// what both endpoints accept.
export function groupingActionFor(rows: readonly LedgerRow[]): GroupingAction {
  const groups = rows.filter((row): row is LedgerGroupRow => isGroupRow(row))
  const members = rows.filter(
    (row): row is LedgerTransactionRow => !isGroupRow(row)
  )
  const [target, ...others] = groups

  if (target === undefined) {
    if (members.length < 2) return { kind: "none" }
    return {
      kind: "create",
      label: `Group ${String(members.length)} transactions`,
      members,
    }
  }

  if (others.length > 0 || members.length === 0) return { kind: "none" }
  return {
    kind: "add",
    label: `Add ${String(members.length)} to group`,
    group: target,
    members,
  }
}
