import type { AccountClass } from "@/lib/domain/accounts"

import type {
  AccountBalance,
  AccountBalancesView,
  AccountConnector,
  AccountConnectorsView,
} from "./api"
import { valuedSum } from "./presentation"

export interface AccountGroup {
  id: AccountClass
  label: string
  total: number | null
  accounts: AccountBalance[]
}

export function accountGroups(balances: AccountBalancesView): AccountGroup[] {
  return balances.groups
    .map((group): AccountGroup => ({
      id: group.accountClass,
      label: group.label,
      total: valuedSum(group.subtotal, group.holdingCount, group.ratelessCount),
      accounts: group.accounts,
    }))
    .filter((group) => group.accounts.length > 0)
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
