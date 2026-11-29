import { describe, expect, it } from "vitest"

import type { LedgerFilterToken } from "./filters"
import { planLedgerQuery } from "./filters"
import { ACCOUNT_CURRENT, ACCOUNT_ISA } from "./fixtures"

const textToken: LedgerFilterToken = { key: "text", value: "tesco" }
const accountToken: LedgerFilterToken = {
  key: "account",
  accountId: ACCOUNT_CURRENT,
  label: "Lloyds Current",
}
const assetToken: LedgerFilterToken = {
  key: "asset",
  assetId: 40,
  label: "VWRL",
}

describe("planLedgerQuery", () => {
  it("reports an unfiltered ledger", () => {
    const plan = planLedgerQuery()
    expect(plan).toMatchObject({
      source: "combined",
      accountId: null,
      query: undefined,
      isFiltered: false,
      hasUnsupportedTokens: false,
    })
  })

  it("executes free text against the query param", () => {
    const plan = planLedgerQuery([textToken])
    expect(plan.query).toBe("tesco")
    expect(plan.appliedTokens).toEqual([textToken])
    expect(plan.unsupportedTokens).toEqual([])
  })

  it("ignores a blank text token entirely", () => {
    const plan = planLedgerQuery([{ key: "text", value: "   " }])
    expect(plan.query).toBeUndefined()
    expect(plan.isFiltered).toBe(false)
  })

  it("switches to the per-account listing for an account token", () => {
    const plan = planLedgerQuery([accountToken])
    expect(plan.source).toBe("account")
    expect(plan.accountId).toBe(ACCOUNT_CURRENT)
  })

  it("lets an asset win over an account as the source", () => {
    const plan = planLedgerQuery([accountToken, assetToken])
    expect(plan.source).toBe("asset")
    expect(plan.accountId).toBe(ACCOUNT_CURRENT)
    expect(plan.assetId).toBe(40)
  })

  it("marks a second account token unsupported instead of silently ignoring it", () => {
    const second: LedgerFilterToken = {
      key: "account",
      accountId: ACCOUNT_ISA,
      label: "Trading 212 ISA",
    }
    const plan = planLedgerQuery([accountToken, second])
    expect(plan.accountId).toBe(ACCOUNT_CURRENT)
    expect(plan.unsupportedTokens).toEqual([second])
    expect(plan.hasUnsupportedTokens).toBe(true)
  })

  it("marks a second text token unsupported rather than concatenating it", () => {
    const second: LedgerFilterToken = { key: "text", value: "coffee" }
    const plan = planLedgerQuery([textToken, second])
    expect(plan.query).toBe("tesco")
    expect(plan.unsupportedTokens).toEqual([second])
  })

  it("never sends text once an account or asset scopes the query", () => {
    for (const scope of [accountToken, assetToken]) {
      const plan = planLedgerQuery([textToken, scope])
      expect(plan.query).toBeUndefined()
      expect(plan.appliedTokens).toEqual([scope])
      expect(plan.unsupportedTokens).toEqual([textToken])
    }
  })

  it("still drops a blank text token rather than reporting it unsupported", () => {
    const plan = planLedgerQuery([{ key: "text", value: "  " }, accountToken])
    expect(plan.unsupportedTokens).toEqual([])
    expect(plan.appliedTokens).toEqual([accountToken])
  })
  it("sends every filter to the whole-ledger listing when asked to combine them", () => {
    const second: LedgerFilterToken = {
      key: "account",
      accountId: ACCOUNT_ISA,
      label: "Trading 212 ISA",
    }
    const plan = planLedgerQuery(
      [
        textToken,
        accountToken,
        second,
        assetToken,
        { key: "category", categoryId: 25, label: "Groceries" },
        { key: "type", type: "regular" },
        { key: "date", from: 100, to: 200 },
      ],
      { combine: true }
    )
    expect(plan).toMatchObject({
      source: "combined",
      query: "tesco",
      accountIds: [ACCOUNT_CURRENT, ACCOUNT_ISA],
      assetId: 40,
      categoryIds: [25],
      types: ["regular"],
      dateFrom: 100,
      dateTo: 200,
      hasUnsupportedTokens: false,
    })
  })

  it("keeps the per-asset listing when liabilities are left out, which only it knows how to do", () => {
    const plan = planLedgerQuery(
      [textToken, { ...assetToken, excludeLiabilities: true }],
      { combine: true }
    )
    expect(plan.source).toBe("asset")
    expect(plan.query).toBeUndefined()
    expect(plan.unsupportedTokens).toEqual([textToken])
  })
})
