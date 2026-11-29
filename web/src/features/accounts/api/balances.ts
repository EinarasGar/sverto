import { useMemo } from "react"

import type { Holding, HoldingsView } from "@/features/portfolio/api"
import { useHoldingsSuspense } from "@/features/portfolio/api"
import type { PropertiesView, Property } from "@/features/properties/api"
import { usePropertiesSuspense } from "@/features/properties/api"
import type { AccountClass } from "@/lib/domain/accounts"
import {
  ACCOUNT_CLASS_LABELS,
  ACCOUNT_CLASS_ORDER,
} from "@/lib/domain/accounts"

import type { AccountSummary, AccountsView } from "./accounts"
import { useAccountsSuspense } from "./accounts"

export interface AccountBalance extends AccountSummary {
  value: number
  holdingCount: number
  ratelessCount: number
  // On a property's own account `loanAccountIds` keep only the listed loans, and
  // `value` includes their holdings.
  property: Property | null
}

export interface AccountClassBalanceGroup {
  accountClass: AccountClass
  label: string
  accounts: AccountBalance[]
  subtotal: number
  holdingCount: number
  ratelessCount: number
}

// `GET /accounts` drops deactivated accounts, but their holdings still count toward net
// worth, and the holdings call never names them.
export interface DeactivatedAccount {
  accountId: string
  name: string
  value: number
  holdingCount: number
  ratelessCount: number
}

export interface AccountBalancesView {
  accounts: AccountBalance[]
  groups: AccountClassBalanceGroup[]
  deactivated: DeactivatedAccount[]
  netWorth: number
}

// Each holding is rounded to cents before it is summed, so the rows, the group totals and
// net worth all add up on screen: half-cent values from a 50% share would otherwise round
// differently in each total.
export function valueInCents(holdings: readonly Holding[]): number {
  const cents = holdings.reduce((sum, holding) => {
    const exact = Number(((holding.value ?? 0) * 100).toPrecision(15))
    return sum + Math.sign(exact) * Math.round(Math.abs(exact))
  }, 0)
  return cents / 100
}

export function buildAccountBalances(
  accountsView: AccountsView,
  holdingsView: HoldingsView,
  propertiesView: PropertiesView
): AccountBalancesView {
  const isListed = (accountId: string) =>
    accountsView.byId[accountId] !== undefined

  const accounts: AccountBalance[] = accountsView.accounts
    .filter((account) => {
      const owner = propertiesView.byLoanAccountId.get(account.accountId)
      return owner === undefined || !isListed(owner.accountId)
    })
    .map((account) => {
      const linked = propertiesView.byAccountId.get(account.accountId)
      const property =
        linked === undefined
          ? null
          : {
              ...linked,
              loanAccountIds: linked.loanAccountIds.filter(isListed),
            }
      const holdings = [account.accountId, ...(property?.loanAccountIds ?? [])]
        .map((accountId) => holdingsView.byAccountId[accountId])
        .filter((entry) => entry !== undefined)
      return {
        ...account,
        value: valueInCents(holdings.flatMap((entry) => entry.holdings)),
        holdingCount: holdings.reduce(
          (sum, entry) => sum + entry.holdings.length,
          0
        ),
        ratelessCount: holdings.reduce(
          (sum, entry) => sum + entry.ratelessCount,
          0
        ),
        property,
      }
    })

  const deactivated = holdingsView.byAccount
    .filter((entry) => accountsView.byId[entry.accountId] === undefined)
    .map((entry): DeactivatedAccount => ({
      accountId: entry.accountId,
      name: `Account ${entry.accountId.slice(0, 8)}`,
      value: valueInCents(entry.holdings),
      holdingCount: entry.holdings.length,
      ratelessCount: entry.ratelessCount,
    }))
    .sort((a, b) => b.value - a.value)

  const groups = ACCOUNT_CLASS_ORDER.map(
    (accountClass): AccountClassBalanceGroup => {
      const members = accounts.filter(
        (account) => account.accountClass === accountClass
      )
      return {
        accountClass,
        label: ACCOUNT_CLASS_LABELS[accountClass],
        accounts: members,
        subtotal: members.reduce((total, account) => total + account.value, 0),
        holdingCount: members.reduce(
          (total, account) => total + account.holdingCount,
          0
        ),
        ratelessCount: members.reduce(
          (total, account) => total + account.ratelessCount,
          0
        ),
      }
    }
  )

  return {
    accounts,
    groups,
    deactivated,
    netWorth: valueInCents(holdingsView.holdings),
  }
}

export interface AccountBalancesQueryParams {
  userId: string
  defaultAssetId: number
}

export function useAccountBalancesSuspense({
  userId,
  defaultAssetId,
}: AccountBalancesQueryParams): AccountBalancesView {
  const accountsView = useAccountsSuspense(userId)
  const holdingsView = useHoldingsSuspense({ userId, defaultAssetId })
  const propertiesView = usePropertiesSuspense(userId)
  return useMemo(
    () => buildAccountBalances(accountsView, holdingsView, propertiesView),
    [accountsView, holdingsView, propertiesView]
  )
}
