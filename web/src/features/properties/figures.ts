import type { AccountSummary, AccountsView } from "@/features/accounts/api"
import type { HoldingsView } from "@/features/portfolio/api"

import type { Property } from "./api"

export interface PropertyLoan {
  accountId: string
  account: AccountSummary | null
  balance: number | null
}

export interface PropertyFigures {
  value: number | null
  loanBalance: number | null
  equity: number | null
  loanToValue: number | null
  loans: PropertyLoan[]
}

export function propertyFigures(
  property: Property,
  accounts: AccountsView,
  wholeHoldings: HoldingsView
): PropertyFigures {
  const own = wholeHoldings.byAccountId[property.accountId]
  const value = own === undefined || own.ratelessCount > 0 ? null : own.value
  const loans = property.loanAccountIds.map((accountId): PropertyLoan => {
    const entry = wholeHoldings.byAccountId[accountId]
    return {
      accountId,
      account: accounts.byId[accountId] ?? null,
      balance:
        entry === undefined ? 0 : entry.ratelessCount > 0 ? null : entry.value,
    }
  })
  const loanBalance = loans.reduce<number | null>(
    (sum, loan) =>
      sum === null || loan.balance === null ? null : sum + loan.balance,
    0
  )

  return {
    value,
    loanBalance,
    equity: value === null || loanBalance === null ? null : value + loanBalance,
    loanToValue:
      value === null || loanBalance === null || value <= 0
        ? null
        : Math.abs(loanBalance) / value,
    loans,
  }
}
