import type { AccountClass } from "@/lib/domain/accounts"

import type {
  AccountBalance,
  AccountBalancesView,
  AccountConnector,
  AccountConnectorsView,
  DeactivatedAccount,
} from "./api"
import { valuedSum } from "./presentation"

export type AccountGroup =
  | {
      kind: "class"
      id: AccountClass
      label: string
      total: number | null
      accounts: AccountBalance[]
    }
  | {
      kind: "deactivated"
      id: "deactivated"
      label: string
      total: number | null
      accounts: DeactivatedAccount[]
    }

function sum<T>(items: readonly T[], pick: (item: T) => number): number {
  return items.reduce((total, item) => total + pick(item), 0)
}

// The Deactivated group is what makes the group totals add up to net worth: deactivated
// accounts keep their holdings. The Accounts page and the dashboard both group this way.
export function accountGroups(balances: AccountBalancesView): AccountGroup[] {
  const groups = balances.groups
    .filter((group) => group.accounts.length > 0)
    .map((group): AccountGroup => ({
      kind: "class",
      id: group.accountClass,
      label: group.label,
      total: valuedSum(group.subtotal, group.holdingCount, group.ratelessCount),
      accounts: group.accounts,
    }))
  const { deactivated } = balances
  if (deactivated.length === 0) return groups
  return [
    ...groups,
    {
      kind: "deactivated",
      id: "deactivated",
      label: "Deactivated",
      total: valuedSum(
        sum(deactivated, (account) => account.value),
        sum(deactivated, (account) => account.holdingCount),
        sum(deactivated, (account) => account.ratelessCount)
      ),
      accounts: deactivated,
    },
  ]
}

export interface AccountIndexRow extends AccountBalance {
  connector: AccountConnector | null
}

export function accountIndexRow(
  connectors: AccountConnectorsView
): (account: AccountBalance) => AccountIndexRow {
  return (account) => ({
    ...account,
    connector: connectors.byAccountId[account.accountId] ?? null,
  })
}
