import { describe, expect, it } from "vitest"

import { ACCOUNT_CLASS_ORDER } from "@/lib/domain/accounts"

import type {
  AccountBalance,
  AccountBalancesView,
  DeactivatedAccount,
} from "./api"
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
    value: 100,
    holdingCount: 1,
    ratelessCount: 0,
    property: null,
    ...overrides,
  }
}

function balances(
  accounts: AccountBalance[],
  deactivated: DeactivatedAccount[] = []
): AccountBalancesView {
  const groups = ACCOUNT_CLASS_ORDER.map((accountClass) => {
    const members = accounts.filter((row) => row.accountClass === accountClass)
    return {
      accountClass,
      label: accountClass,
      accounts: members,
      subtotal: members.reduce((sum, row) => sum + row.value, 0),
      holdingCount: members.reduce((sum, row) => sum + row.holdingCount, 0),
      ratelessCount: members.reduce((sum, row) => sum + row.ratelessCount, 0),
    }
  })
  return { accounts, groups, deactivated, netWorth: 0 }
}

describe("accountGroups", () => {
  it("drops empty classes, keeps liabilities last, then the deactivated accounts", () => {
    const groups = accountGroups(
      balances(
        [
          account({
            accountId: "debt",
            accountClass: "liabilities",
            value: -50,
          }),
          account({ accountId: "cash" }),
        ],
        [
          {
            accountId: "gone",
            name: "Account gone",
            value: 20,
            holdingCount: 1,
            ratelessCount: 0,
          },
        ]
      )
    )
    expect(groups.map((group) => [group.id, group.total])).toEqual([
      ["cash", 100],
      ["liabilities", -50],
      ["deactivated", 20],
    ])
  })

  it("leaves a group total empty, not zero, when every holding in it is rateless", () => {
    const groups = accountGroups(
      balances([account({ value: 0, holdingCount: 2, ratelessCount: 2 })])
    )
    expect(groups[0]?.total).toBeNull()
  })
})
