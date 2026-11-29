import { describe, expect, it } from "vitest"

import type { GroupTransactionItem } from "@/api"

import type { LedgerRow } from "../api"
import { toGroupRow, toLookupIndex, toTransactionRow } from "../api"
import { groupItem, lookupTables, regular } from "../api/fixtures"

import { groupingActionFor } from "./selection"

const LOOKUP = toLookupIndex(lookupTables)

function transaction(transactionId: string): LedgerRow {
  return toTransactionRow(regular({ transaction_id: transactionId }), LOOKUP)
}

function group(groupId: string): LedgerRow {
  return toGroupRow(
    {
      ...(groupItem([
        regular({ transaction_id: `${groupId}-child` }),
      ]) as GroupTransactionItem),
      group_id: groupId,
    },
    LOOKUP
  )
}

describe("groupingActionFor", () => {
  it("offers nothing on an empty selection or a single transaction", () => {
    expect(groupingActionFor([])).toEqual({ kind: "none" })
    expect(groupingActionFor([transaction("tx-a")])).toEqual({ kind: "none" })
  })

  it("offers a new group for two or more loose transactions", () => {
    const action = groupingActionFor([transaction("tx-a"), transaction("tx-b")])
    expect(action.kind).toBe("create")
    if (action.kind !== "create") return
    expect(action.label).toBe("Group 2 transactions")
    expect(action.members).toHaveLength(2)
  })

  it("offers an add when one group is selected alongside transactions", () => {
    const action = groupingActionFor([group("group-1"), transaction("tx-a")])
    expect(action.kind).toBe("add")
    if (action.kind !== "add") return
    expect(action.label).toBe("Add 1 to group")
    expect(action.group.groupId).toBe("group-1")
    expect(action.members).toHaveLength(1)
  })

  it("offers nothing for two groups, or a group alone", () => {
    expect(
      groupingActionFor([
        group("group-1"),
        group("group-2"),
        transaction("tx-a"),
      ])
    ).toEqual({ kind: "none" })
    expect(groupingActionFor([group("group-1")])).toEqual({ kind: "none" })
  })
})
