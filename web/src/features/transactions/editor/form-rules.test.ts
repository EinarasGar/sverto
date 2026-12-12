import { describe, expect, it } from "vitest"

import { emptyDraft, setSlot } from "./draft"
import {
  withStartingAccount,
  withSuggestedCurrency,
  writeSlots,
} from "./form-rules"
import { editorTypeView, fittedToType } from "./layout"
import type { EditorReferences } from "./references"

const SEED = { date: 1_753_920_000 }
const GBP = 1
const EUR = 2
const SHARE = 40

const references: EditorReferences = {
  offersAccount: (accountId) => accountId !== "closed",
  accountOptions: () => [],
  currencyOptions: [],
  categoryOptions: [],
  currencyById: {},
  suggestedCurrency: (accountId) =>
    accountId === "sterling" ? GBP : accountId === "euro" ? EUR : null,
}

describe("the currency an account brings", () => {
  const view = editorTypeView("regular")
  const [slot] = view.slots
  if (slot === undefined) throw new Error("a purchase has one entry")
  const started = withStartingAccount(
    view,
    emptyDraft({ ...SEED, type: "regular" }),
    "sterling",
    references
  )

  it("follows the account while nobody chose a currency", () => {
    const moved = withSuggestedCurrency(
      setSlot(started, slot.key, { accountId: "euro" }),
      view,
      [slot],
      "euro",
      references,
      "sterling"
    )
    expect(moved.slots[slot.key].assetId).toBe(EUR)
  })

  it("leaves a currency the account did not bring", () => {
    const chosen = setSlot(started, slot.key, { assetId: 99 })
    const moved = withSuggestedCurrency(
      chosen,
      view,
      [slot],
      "euro",
      references,
      "sterling"
    )
    expect(moved.slots[slot.key].assetId).toBe(99)
  })

  it("does not start on an account that no longer exists", () => {
    const draft = emptyDraft({ ...SEED, type: "regular" })
    expect(withStartingAccount(view, draft, "closed", references)).toBe(draft)
  })
})

describe("the second side of a two-sided type", () => {
  it("copies the first side of an asset transfer until the two differ", () => {
    const view = editorTypeView("asset_balance_transfer")
    const [from, to] = view.slots
    if (from === undefined || to === undefined) throw new Error("two sides")
    let draft = emptyDraft({ ...SEED, type: "asset_balance_transfer" })
    draft = writeSlots(view, draft, [from], { amountText: "3" })
    expect(draft.slots[to.key].amountText).toBe("3")

    draft = writeSlots(view, draft, [to], { amountText: "2.9" })
    draft = writeSlots(view, draft, [from], { amountText: "4" })
    expect(draft.slots[to.key].amountText).toBe("2.9")
  })
})

describe("a type change", () => {
  it("empties a currency field that would hold a share, and a transfer's repeated account", () => {
    let draft = emptyDraft({ ...SEED, type: "asset_purchase" })
    draft = setSlot(draft, "primary", { accountId: "isa", assetId: SHARE })
    draft = setSlot(draft, "counter", { accountId: "isa", assetId: GBP })
    const view = editorTypeView("cash_balance_transfer")
    const [from, to] = view.slots
    if (from === undefined || to === undefined) throw new Error("two sides")

    const fitted = fittedToType(
      view,
      { ...draft, type: "cash_balance_transfer" },
      (assetId) => assetId === GBP
    )

    expect(fitted.slots[from.key].assetId).not.toBe(SHARE)
    expect(fitted.slots[to.key].assetId).not.toBe(SHARE)
    expect(fitted.slots[from.key].accountId).toBe("isa")
    expect(fitted.slots[to.key].accountId).toBeNull()
  })
})
