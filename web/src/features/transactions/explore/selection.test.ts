import { describe, expect, it } from "vitest"

import { toLedgerRows, toLookupIndex } from "../api"
import {
  accountFees,
  ghostTransfer,
  groupItem,
  individualItem,
  lookupTables,
  regular,
} from "../api/fixtures"

import { selectionActions, selectionTargets } from "./selection"

const rows = toLedgerRows(
  [
    individualItem(regular()),
    individualItem(ghostTransfer()),
    individualItem(
      regular({ transaction_id: "tx-hidden", visibility: "hidden" })
    ),
    groupItem([regular({ transaction_id: "tx-a" }), accountFees()]),
  ],
  toLookupIndex(lookupTables)
)

function targets(...ids: string[]) {
  return selectionTargets(rows, new Set(ids))
}

describe("what a selection acts on", () => {
  it("counts nothing when nothing is chosen", () => {
    expect(targets().count).toBe(0)
  })

  it("names a transaction by its own id", () => {
    expect(targets("tx-regular").transactionIds).toEqual(["tx-regular"])
    expect(targets("tx-regular").groupIds).toEqual([])
  })

  it("deletes a group as a group, never as its children", () => {
    const chosen = targets("group-1")
    expect(chosen.groupIds).toEqual(["group-1"])
    expect(chosen.transactionIds).toEqual([])
  })

  it("carries each chosen row's own visibility, group children included", () => {
    const chosen = targets("tx-regular", "tx-ghost", "tx-hidden")
    expect(chosen.subjects).toEqual([
      { transactionId: "tx-regular", visibility: "default" },
      { transactionId: "tx-ghost", visibility: "ghost" },
      { transactionId: "tx-hidden", visibility: "hidden" },
    ])
    expect(targets("group-1").subjects.map((s) => s.transactionId)).toEqual([
      "tx-a",
      "tx-fee",
    ])
  })

  it("forgets ids that are no longer on screen rather than inflating the count", () => {
    const chosen = targets("tx-regular", "tx-from-a-previous-filter")
    expect(chosen.count).toBe(1)
    expect(chosen.transactionIds).toEqual(["tx-regular"])
  })
})

describe("what the bulk bar offers", () => {
  it("only offers Mark reviewed when something chosen is unreviewed", () => {
    expect(selectionActions(targets("tx-regular")).review.isBlocked).toBe(true)
    expect(selectionActions(targets("tx-ghost")).review.isBlocked).toBe(false)
  })

  it("blocks Mark reviewed when nothing is chosen", () => {
    expect(selectionActions(targets()).review.isBlocked).toBe(true)
  })
})
