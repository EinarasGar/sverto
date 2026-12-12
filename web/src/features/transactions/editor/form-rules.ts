import type { EditorDraft, EditorEntryDraft } from "./draft"
import { mirrorSlot, setSlot } from "./draft"
import type { EditorSlotView, EditorTypeView } from "./layout"
import { followedBySecondSide } from "./layout"
import type { EditorReferences } from "./references"

// An account answers the currency question too. It fills a cash slot nobody has chosen a
// currency for, and replaces one that only came from the account chosen before. A shared
// currency is written to both entries or to neither.
export function withSuggestedCurrency(
  draft: EditorDraft,
  view: EditorTypeView,
  targets: readonly EditorSlotView[],
  accountId: string | null,
  references: EditorReferences,
  previousAccountId: string | null = null
): EditorDraft {
  const assetId = references.suggestedCurrency(accountId)
  if (assetId === null) return draft
  const inherited = references.suggestedCurrency(previousAccountId)
  const unchosen = (current: number | null) =>
    current === null || current === inherited
  if (view.sharedAsset) {
    return view.slots.every((slot) => unchosen(draft.slots[slot.key].assetId))
      ? mirrorSlot(draft, { assetId })
      : draft
  }
  return targets.reduce((next, target) => {
    if (target.shape.amountKind !== "cash") return next
    if (!unchosen(next.slots[target.key].assetId)) return next
    return setSlot(next, target.key, { assetId })
  }, draft)
}

// The account goes to the side shown first (the one money or units leave from), and to the
// other side as well where the two share an account or usually have the same one. It never
// replaces an account already there.
export function withStartingAccount(
  view: EditorTypeView,
  draft: EditorDraft,
  accountId: string,
  references: EditorReferences
): EditorDraft {
  const [first] = view.slots
  if (first === undefined || !references.offersAccount(accountId)) return draft
  if (draft.slots[first.key].accountId !== null) return draft
  const both =
    view.sharedAccount || followedBySecondSide(view.type).includes("accountId")
  const targets = both ? view.slots : [first]
  const placed = both
    ? mirrorSlot(draft, { accountId })
    : setSlot(draft, first.key, { accountId })
  return withSuggestedCurrency(placed, view, targets, accountId, references)
}

type SlotPatch = Partial<
  Pick<EditorEntryDraft, "accountId" | "assetId" | "amountText">
>

// One control can stand for both entries (a shared account, a transfer's amount). Where
// the two sides are separate controls, a change to the first side also reaches the second
// for as long as the second still equals what the first held.
export function writeSlots(
  view: EditorTypeView,
  draft: EditorDraft,
  slots: readonly EditorSlotView[],
  patch: SlotPatch
): EditorDraft {
  const [only] = slots
  if (slots.length > 1 || only === undefined) return mirrorSlot(draft, patch)
  const next = setSlot(draft, only.key, patch)
  const [first, second] = view.slots
  if (second === undefined || first?.key !== only.key) return next
  const before = draft.slots[first.key]
  const other = draft.slots[second.key]
  const followed: SlotPatch = {}
  for (const property of followedBySecondSide(view.type)) {
    if (!(property in patch) || other[property] !== before[property]) continue
    Object.assign(followed, { [property]: patch[property] })
  }
  return Object.keys(followed).length === 0
    ? next
    : setSlot(next, second.key, followed)
}
