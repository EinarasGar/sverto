import type {
  AnyTransactionTypeConfig,
  CounterpartySide,
  TransactionRuleKind,
  TransactionTypeTag,
} from "@/lib/domain/transaction-types"
import {
  counterpartySide,
  impliedUnitPrice,
  TRANSACTION_TYPE_CONFIG,
} from "@/lib/domain/transaction-types"

import type {
  EditorDraft,
  EditorEntryDraft,
  EditorSlotKey,
  EditorSlotShape,
} from "./draft"
import { RATE_LABEL, ratePer, UNIT_PRICE_LABEL } from "./copy"
import {
  magnitudeOf,
  mirrorSlot,
  setSlot,
  slotKeyOfField,
  slotShapes,
} from "./draft"

export type EditorLayout = "single" | "dual"

export interface EditorSlotView {
  readonly key: EditorSlotKey
  readonly shape: EditorSlotShape
  readonly isIncoming: boolean
  readonly currencyOnly: boolean
}

export interface EditorTypeView {
  readonly type: TransactionTypeTag
  readonly config: AnyTransactionTypeConfig
  readonly layout: EditorLayout
  readonly slots: readonly EditorSlotView[]
  readonly sharedAccount: boolean
  readonly sharedAsset: boolean
  readonly lockedMagnitude: boolean
  readonly showsCategory: boolean
  readonly showsDescription: boolean
  readonly showsOriginAsset: boolean
  readonly counterpartySide: CounterpartySide | null
  readonly showsUnitPrice: boolean
  readonly showsFlowToggle: boolean
}

function hasRule(
  config: AnyTransactionTypeConfig,
  kind: TransactionRuleKind
): boolean {
  return config.rules.some((rule) => rule.kind === kind)
}

function slotView(
  config: AnyTransactionTypeConfig,
  shape: EditorSlotShape
): EditorSlotView {
  return {
    key: slotKeyOfField(config, shape.field),
    shape,
    isIncoming: shape.placement === "incoming",
    // A purchase can be in any asset the account holds, as it can in the apps. Every
    // other cash entry is a currency.
    currencyOnly: shape.amountKind === "cash" && config.type !== "regular",
  }
}

// Outgoing first: source order is the only thing that says which side is which.
function orderedSlots(
  config: AnyTransactionTypeConfig
): readonly EditorSlotView[] {
  const views = slotShapes(config).map((shape) => slotView(config, shape))
  if (views.length < 2) return views
  return [...views].sort((a, b) => Number(a.isIncoming) - Number(b.isIncoming))
}

export function editorTypeView(type: TransactionTypeTag): EditorTypeView {
  const config: AnyTransactionTypeConfig = TRANSACTION_TYPE_CONFIG[type]
  const slots = orderedSlots(config)
  return {
    type,
    config,
    layout: slots.length > 1 ? "dual" : "single",
    slots,
    sharedAccount: hasRule(config, "sameAccount"),
    sharedAsset: hasRule(config, "sameAsset"),
    lockedMagnitude: hasRule(config, "equalMagnitude"),
    showsCategory: config.fields.category,
    showsDescription: config.fields.description,
    showsOriginAsset: config.fields.originAsset,
    counterpartySide: counterpartySide(type),
    showsUnitPrice: config.fields.unitPrice,
    showsFlowToggle: slots.some((slot) => slot.shape.sign === "nonZero"),
  }
}

// A value one control writes to both entries must start equal on both, or the control
// shows one entry while the other fails validation unseen.
export function withSharedSlots(
  view: EditorTypeView,
  draft: EditorDraft
): EditorDraft {
  const [first, second] = view.slots
  if (first === undefined || second === undefined) return draft
  const a = draft.slots[first.key]
  const b = draft.slots[second.key]
  const shared: Partial<EditorEntryDraft> = {
    ...(view.sharedAccount ? { accountId: a.accountId ?? b.accountId } : {}),
    ...(view.sharedAsset ? { assetId: a.assetId ?? b.assetId } : {}),
    ...(view.lockedMagnitude
      ? { amountText: a.amountText === "" ? b.amountText : a.amountText }
      : {}),
  }
  return Object.keys(shared).length === 0 ? draft : mirrorSlot(draft, shared)
}

// On a type whose two sides are saved apart, the second side starts as a copy of the first
// wherever the two usually agree: a trade or exchange happens inside one account, and a transfer moves
// the same units of the same asset. It stops following once the two differ.
export function followedBySecondSide(
  type: TransactionTypeTag
): readonly (keyof Pick<
  EditorEntryDraft,
  "accountId" | "assetId" | "amountText"
>)[] {
  if (type === "asset_trade" || type === "currency_exchange") {
    return ["accountId"]
  }
  if (type === "asset_balance_transfer") return ["assetId", "amountText"]
  return []
}

// What a type change carries over has to fit the new type's fields: a currency field
// cannot hold a share, and a transfer cannot start with one account on both sides.
export function fittedToType(
  view: EditorTypeView,
  draft: EditorDraft,
  isCurrency: (assetId: number) => boolean
): EditorDraft {
  let fitted = withSharedSlots(view, draft)
  for (const slot of view.slots) {
    const assetId = fitted.slots[slot.key].assetId
    if (slot.currencyOnly && assetId !== null && !isCurrency(assetId)) {
      fitted = view.sharedAsset
        ? mirrorSlot(fitted, { assetId: null })
        : setSlot(fitted, slot.key, { assetId: null })
    }
  }
  const [first, second] = view.slots
  if (
    first !== undefined &&
    second !== undefined &&
    hasRule(view.config, "differentAccounts") &&
    fitted.slots[first.key].accountId === fitted.slots[second.key].accountId
  ) {
    fitted = setSlot(fitted, second.key, { accountId: null })
  }
  return fitted
}

export interface ImpliedRateView {
  readonly label: string
  readonly value: number
  readonly note: string | null
}

function perNote(
  numerator: string | null,
  denominator: string | null
): string | null {
  if (numerator === null || denominator === null) return null
  return ratePer(numerator, denominator)
}

export function impliedRateView(
  view: EditorTypeView,
  draft: EditorDraft,
  assetName: (assetId: number | null) => string | null
): ImpliedRateView | null {
  if (!view.showsUnitPrice) return null
  const unitSlots = view.slots.filter(
    (slot) => slot.shape.amountKind === "units"
  )
  const cashSlots = view.slots.filter(
    (slot) => slot.shape.amountKind === "cash"
  )
  const [cash] = cashSlots
  const [given, received] = unitSlots.length === 0 ? cashSlots : unitSlots

  if (unitSlots.length === 1 && given !== undefined && cash !== undefined) {
    const value = impliedUnitPrice(
      magnitudeOf(draft.slots[given.key]),
      magnitudeOf(draft.slots[cash.key])
    )
    if (value === null) return null
    return {
      label: UNIT_PRICE_LABEL,
      value,
      note: perNote(
        assetName(draft.slots[cash.key].assetId),
        assetName(draft.slots[given.key].assetId)
      ),
    }
  }

  if (given !== undefined && received !== undefined) {
    const value = impliedUnitPrice(
      magnitudeOf(draft.slots[received.key]),
      magnitudeOf(draft.slots[given.key])
    )
    if (value === null) return null
    return {
      label: RATE_LABEL,
      value,
      note: perNote(
        assetName(draft.slots[given.key].assetId),
        assetName(draft.slots[received.key].assetId)
      ),
    }
  }

  return null
}
