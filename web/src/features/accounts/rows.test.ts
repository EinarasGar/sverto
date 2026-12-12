import { describe, expect, it } from "vitest"

import { ACCOUNT_CLASS_ORDER } from "@/lib/domain/accounts"

import type { AccountBalance, AccountBalancesView } from "./api"
import { accountGroups } from "./rows"

function account(overrides: Partial<AccountBalance> = {}): AccountBalance {
  return {
    accountId: "a1",
    name: "Lloyds Current",
    accountTypeId: 1,
    accountTypeName: "Current",
    accountClass: "cash",
    isLiquid: true,
    isLiability: false,
    liquidityTypeId: 1,
    liquidityTypeName: "Liquid",
    ownershipShare: 1,
    ownershipSharePercent: 100,
    isJoint: false,
    suggestedCurrencyAssetId: null,
    suggestedCurrency: null,
    hidden: false,
    value: 100,
    holdingCount: 1,
    ratelessCount: 0,
    property: null,
    ...overrides,
  }
}

function balances(accounts: AccountBalance[]): AccountBalancesView {
  const groups = ACCOUNT_CLASS_ORDER.map((accountClass) => {
    const members = accounts.filter(
      (row) => row.accountClass === accountClass && !row.hidden
    )
    return {
      accountClass,
      label: accountClass,
      accounts: members,
      subtotal: members.reduce((sum, row) => sum + row.value, 0),
      holdingCount: members.reduce((sum, row) => sum + row.holdingCount, 0),
      ratelessCount: members.reduce((sum, row) => sum + row.ratelessCount, 0),
    }
  })
  return { accounts, groups, netWorth: 0 }
}

describe("accountGroups", () => {
  it("drops empty classes and keeps liabilities last", () => {
    const groups = accountGroups(
      balances([
        account({
          accountId: "debt",
          accountClass: "liabilities",
          value: -50,
        }),
        account({ accountId: "cash" }),
        account({ accountId: "old", hidden: true, value: 20 }),
        account({
          accountId: "empty",
          hidden: true,
          value: 0,
          holdingCount: 0,
        }),
        account({
          accountId: "old-card",
          accountClass: "other",
          hidden: true,
          value: 0,
          holdingCount: 0,
        }),
      ])
    )
    expect(groups.map((group) => [group.id, group.total])).toEqual([
      ["cash", 100],
      ["liabilities", -50],
    ])
  })

  it("leaves a group total empty, not zero, when every holding in it is rateless", () => {
    const groups = accountGroups(
      balances([account({ value: 0, holdingCount: 2, ratelessCount: 2 })])
    )
    expect(groups[0]?.total).toBeNull()
  })
})
