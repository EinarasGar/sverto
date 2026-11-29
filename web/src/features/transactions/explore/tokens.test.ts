import { describe, expect, it } from "vitest"

import { planLedgerQuery } from "../api"

import type { ExploreSearch, TokenLabels } from "./tokens"
import {
  buildLedgerTokens,
  CLEARED_SEARCH,
  readKeys,
  writeKeys,
} from "./tokens"

const LABELS: TokenLabels = {
  accountName: (accountId) => (accountId === "a1" ? "Lloyds Current" : null),
  assetName: () => "VWRL",
}

function tokens(search: ExploreSearch) {
  return buildLedgerTokens(search, LABELS)
}

describe("building tokens from the URL", () => {
  it("resolves an account id to its name", () => {
    expect(tokens({ account: "a1" })).toEqual([
      { key: "account", accountId: "a1", label: "Lloyds Current" },
    ])
  })

  it("drops a blank text filter rather than emitting an empty token", () => {
    expect(tokens({ q: "   " })).toEqual([])
  })

  it("never sends text alongside an account", () => {
    const plan = planLedgerQuery(tokens({ q: "tesco", account: "a1" }))
    expect(plan.query).toBeUndefined()
    expect(plan.source).toBe("account")
  })

  it("lets an asset win over an account as the source", () => {
    const plan = planLedgerQuery(
      tokens({ account: "a1", asset: 40, excludeLiabilities: true })
    )
    expect(plan.source).toBe("asset")
    expect(plan.excludeLiabilities).toBe(true)
  })

  it("keeps text applied when no account narrows the source", () => {
    expect(planLedgerQuery(tokens({ q: "tesco" })).query).toBe("tesco")
  })

  it("clears every filter dimension at once and keeps grouping", () => {
    expect(Object.keys(CLEARED_SEARCH).sort()).toEqual([
      "account",
      "asset",
      "category",
      "excludeLiabilities",
      "from",
      "q",
      "to",
      "type",
    ])
    expect(tokens(CLEARED_SEARCH)).toEqual([])
  })
})

describe("expanded group keys", () => {
  it("round-trips a comma list and drops empties", () => {
    expect([...readKeys("g1,,g2")]).toEqual(["g1", "g2"])
    expect(writeKeys(new Set())).toBeUndefined()
    expect(writeKeys(new Set(["g1", "g2"]))).toBe("g1,g2")
  })
})
