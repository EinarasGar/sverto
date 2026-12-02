import type { AccountsView } from "@/features/accounts/api"
import type {
  AccountHoldings,
  FoldedHoldings,
  HoldingsView,
} from "@/features/portfolio/api"
import { accountLabel } from "@/lib/domain/refs"
import type { UserId } from "@/lib/query"

export type FilterGroupKind = "accounts" | "properties" | "liabilities"

export const FILTER_GROUP_LABELS: Record<FilterGroupKind, string> = {
  accounts: "Accounts",
  properties: "Properties",
  liabilities: "Liabilities",
}

// A property row's id is its own account; its loans hide with it.
export interface FilterRow {
  accountId: string
  excludes: string[]
  name: string
  ownershipShare: number | null
  // Null when a holding in it has no rate: a partial sum would read as the whole.
  value: number | null
  hidden: boolean
}

export interface FilterGroup {
  kind: FilterGroupKind
  rows: FilterRow[]
}

function storageKey(userId: UserId): string {
  return `sverto.portfolio.hidden-accounts.${userId}`
}

// Storage can be blocked (private windows); the portfolio then shows everything.
export function readHiddenAccounts(userId: UserId): string[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey(userId)) ?? "[]"
    )
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : []
  } catch {
    return []
  }
}

export function saveHiddenAccounts(
  userId: UserId,
  accountIds: readonly string[]
): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(accountIds))
  } catch {
    return
  }
}

export function buildFilterGroups(
  view: HoldingsView,
  folded: FoldedHoldings,
  hidden: ReadonlySet<string>,
  accounts: AccountsView | undefined
): FilterGroup[] {
  const folds = new Set([
    ...folded.liabilities.map((entry) => entry.accountId),
    ...folded.properties.flatMap((entry) => [
      entry.property.accountId,
      ...entry.property.loanAccountIds,
    ]),
  ])
  const row = (
    entry: { value: number; ratelessCount: number },
    accountId: string,
    name: string,
    ownershipShare: number | null,
    loanAccountIds: readonly string[] = []
  ): FilterRow => ({
    accountId,
    excludes: [accountId, ...loanAccountIds],
    name,
    ownershipShare,
    value: entry.ratelessCount > 0 ? null : entry.value,
    hidden: hidden.has(accountId),
  })
  const accountRow = (entry: AccountHoldings) =>
    row(
      entry,
      entry.accountId,
      entry.account === null ? "Unknown account" : accountLabel(entry.account),
      accounts?.byId[entry.accountId]?.ownershipShare ?? null
    )

  const groups: FilterGroup[] = [
    {
      kind: "accounts",
      rows: view.byAccount
        .filter((entry) => !folds.has(entry.accountId))
        .map(accountRow),
    },
    {
      kind: "properties",
      rows: folded.properties.map((entry) =>
        row(
          entry,
          entry.property.accountId,
          entry.property.name,
          entry.property.ownershipShare,
          entry.property.loanAccountIds
        )
      ),
    },
    {
      kind: "liabilities",
      rows: folded.liabilities.map(accountRow),
    },
  ]
  return groups.filter((group) => group.rows.length > 0)
}

// Only rows on screen exclude anything: a saved id that is no longer a row (an emptied
// account, a loan now linked to a property) stays saved but filters nothing. Sorted, so
// the same set always makes the same history query key.
export function excludedAccountIds(groups: readonly FilterGroup[]): string[] {
  return [
    ...new Set(
      groups.flatMap((group) =>
        group.rows.flatMap((row) => (row.hidden ? row.excludes : []))
      )
    ),
  ].sort()
}
