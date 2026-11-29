import { describe, expect, it } from "vitest"

import { toProposalView } from "./proposals"
import type { ProposalPart } from "./types"

function proposal(name: string, args: unknown): ProposalPart {
  return { kind: "proposal", toolCallId: "c1", name, args, decision: "pending" }
}

describe("toProposalView", () => {
  const view = toProposalView(
    proposal("create_transaction", {
      date: "2026-06-04",
      description: "Tesco",
      amount: 42.18,
      account_id: "acc-1",
      category_id: 7,
      asset_id: 1,
    })
  )

  it("names what will be written in the product's words", () => {
    expect(view.title).toBe("Record a transaction")
  })

  it("types each argument so ids can be resolved rather than printed raw", () => {
    const byKey = Object.fromEntries(
      view.fields.map((field) => [field.key, field.value])
    )
    expect(byKey.account_id).toEqual({ kind: "account", accountId: "acc-1" })
    expect(byKey.category_id).toEqual({ kind: "category", categoryId: 7 })
    expect(byKey.amount).toEqual({ kind: "amount", value: 42.18, assetId: 1 })
    expect(byKey.date).toEqual({ kind: "date", value: "2026-06-04" })
  })

  it("orders the fields the way the card reads them, description first", () => {
    expect(view.fields[0]?.key).toBe("description")
  })

  it("shows every argument, so nothing the tool would write is hidden", () => {
    const keys = [...view.fields, ...view.extras].map((field) => field.key)
    expect(keys.sort()).toEqual([
      "account_id",
      "amount",
      "asset_id",
      "category_id",
      "date",
      "description",
    ])
  })

  it("marks a delete as destructive", () => {
    expect(
      toProposalView(proposal("delete_transaction", { transaction_id: "t1" }))
        .destructive
    ).toBe(true)
    expect(view.destructive).toBe(false)
  })

  it("still renders a tool it has no title for, from its own name", () => {
    const unknown = toProposalView(
      proposal("record_something_new", { foo: "bar" })
    )
    expect(unknown.title).toBe("Record something new")
    expect(unknown.extras[0]).toEqual({
      key: "foo",
      label: "Foo",
      value: { kind: "text", text: "bar" },
    })
  })

  it("drops nulls rather than printing an empty row", () => {
    const partial = toProposalView(
      proposal("record_fee", {
        account_id: "a",
        asset_id: 1,
        amount: 3,
        date: null,
      })
    )
    expect(
      [...partial.fields, ...partial.extras].some(
        (field) => field.key === "date"
      )
    ).toBe(false)
  })
})
