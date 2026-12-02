import type { RequiredIdentifiableTransaction, TransactionFeeType } from "@/api"
import type {
  AnyTransactionTypeConfig,
  TransactionAmountKind,
  TransactionEntryPlacement,
  TransactionEntrySign,
  TransactionTypeTag,
} from "@/lib/domain/transaction-types"
import { TRANSACTION_TYPE_CONFIG } from "@/lib/domain/transaction-types"

import { counterpartyOf, rawLegs } from "../api"
import { moneyText, parseMoney } from "./money"

export type EditorSlotKey = "primary" | "counter"

export type EditorFlow = "out" | "in"

export interface EditorSlotShape {
  readonly field: string
  readonly placement: TransactionEntryPlacement
  readonly sign: TransactionEntrySign
  readonly amountKind: TransactionAmountKind
  readonly label: string
  readonly accountLabel: string
}

export interface EditorEntryDraft {
  readonly accountId: string | null
  readonly assetId: number | null
  readonly amountText: string
  readonly flow: EditorFlow
  readonly entryId: number | null
}

export interface EditorFeeDraft {
  readonly key: string
  readonly accountId: string | null
  readonly assetId: number | null
  readonly amountText: string
  readonly feeType: TransactionFeeType
  readonly entryId: number | null
}

export interface EditorDraft {
  readonly type: TransactionTypeTag | null
  readonly date: number | null
  readonly slots: Readonly<Record<EditorSlotKey, EditorEntryDraft>>
  readonly categoryId: number | null
  readonly description: string
  readonly counterparty: string
  readonly originAssetId: number | null
  readonly fees: readonly EditorFeeDraft[]
}

export const EMPTY_ENTRY_DRAFT: EditorEntryDraft = {
  accountId: null,
  assetId: null,
  amountText: "",
  flow: "out",
  entryId: null,
}

export function magnitudeOf(input: { amountText: string }): number | null {
  const value = parseMoney(input.amountText)
  return value === null ? null : Math.abs(value)
}

export function isBlankAmount(input: { amountText: string }): boolean {
  return input.amountText.trim() === ""
}

export function amountTextOf(amount: number): string {
  return moneyText(Math.abs(amount))
}

export function slotShapes(
  config: AnyTransactionTypeConfig
): readonly EditorSlotShape[] {
  return config.entries
}

export function slotShapeFor(
  config: AnyTransactionTypeConfig,
  key: EditorSlotKey
): EditorSlotShape | null {
  const shapes = slotShapes(config)
  const primary = shapes.find((shape) => shape.field === config.primaryEntry)
  if (key === "primary") return primary ?? null
  return shapes.find((shape) => shape.field !== config.primaryEntry) ?? null
}

export function slotKeyOfField(
  config: AnyTransactionTypeConfig,
  field: string
): EditorSlotKey {
  return field === config.primaryEntry ? "primary" : "counter"
}

export function signedAmountOf(
  shape: EditorSlotShape,
  entry: EditorEntryDraft
): number | undefined {
  const magnitude = magnitudeOf(entry)
  if (magnitude === null) return undefined
  switch (shape.sign) {
    case "positive":
      return magnitude
    case "negative":
      return -magnitude
    case "nonZero":
      return entry.flow === "out" ? -magnitude : magnitude
  }
}

function flowForSign(
  sign: TransactionEntrySign,
  current: EditorFlow
): EditorFlow {
  switch (sign) {
    case "positive":
      return "in"
    case "negative":
      return "out"
    case "nonZero":
      return current
  }
}

function retarget(
  entry: EditorEntryDraft,
  shape: EditorSlotShape | null
): EditorEntryDraft {
  if (shape === null) return { ...entry, entryId: null }
  return {
    ...entry,
    entryId: null,
    flow: flowForSign(shape.sign, entry.flow),
  }
}

export function emptyDraft(input: {
  date: number
  type?: TransactionTypeTag | null
}): EditorDraft {
  const draft: EditorDraft = {
    type: null,
    date: input.date,
    slots: { primary: EMPTY_ENTRY_DRAFT, counter: EMPTY_ENTRY_DRAFT },
    categoryId: null,
    description: "",
    counterparty: "",
    originAssetId: null,
    fees: [],
  }
  const type = input.type ?? null
  return type === null ? draft : withType(draft, type)
}

// Both slots survive a type change so switching back restores them; entry ids do not,
// since they name rows of the old shape.
export function withType(
  draft: EditorDraft,
  type: TransactionTypeTag
): EditorDraft {
  if (draft.type === type) return draft
  const config: AnyTransactionTypeConfig = TRANSACTION_TYPE_CONFIG[type]
  return {
    ...draft,
    type,
    slots: {
      primary: retarget(draft.slots.primary, slotShapeFor(config, "primary")),
      counter: retarget(draft.slots.counter, slotShapeFor(config, "counter")),
    },
    fees: draft.fees.map((fee) => ({ ...fee, entryId: null })),
  }
}

export function setSlot(
  draft: EditorDraft,
  key: EditorSlotKey,
  patch: Partial<EditorEntryDraft>
): EditorDraft {
  return {
    ...draft,
    slots: { ...draft.slots, [key]: { ...draft.slots[key], ...patch } },
  }
}

export function mirrorSlot(
  draft: EditorDraft,
  patch: Partial<EditorEntryDraft>
): EditorDraft {
  return {
    ...draft,
    slots: {
      primary: { ...draft.slots.primary, ...patch },
      counter: { ...draft.slots.counter, ...patch },
    },
  }
}

export function clearedForNext(draft: EditorDraft): EditorDraft {
  return {
    ...draft,
    description: "",
    counterparty: "",
    slots: {
      primary: { ...draft.slots.primary, amountText: "", entryId: null },
      counter: { ...draft.slots.counter, amountText: "", entryId: null },
    },
    fees: [],
  }
}

let feeKeySeed = 0

export function newFeeDraft(assetId: number | null): EditorFeeDraft {
  feeKeySeed += 1
  return {
    key: `fee-${String(feeKeySeed)}`,
    accountId: null,
    assetId,
    amountText: "",
    feeType: "transaction",
    entryId: null,
  }
}

function categoryIdOf(
  transaction: RequiredIdentifiableTransaction
): number | null {
  return transaction.type === "regular" ? transaction.category_id : null
}

function descriptionOf(transaction: RequiredIdentifiableTransaction): string {
  if (transaction.type !== "regular") return ""
  return transaction.description ?? ""
}

function originAssetIdOf(
  transaction: RequiredIdentifiableTransaction
): number | null {
  return transaction.type === "cash_dividend"
    ? transaction.origin_asset_id
    : null
}

export function draftFromTransaction(
  transaction: RequiredIdentifiableTransaction
): EditorDraft {
  const slots: Record<EditorSlotKey, EditorEntryDraft> = {
    primary: EMPTY_ENTRY_DRAFT,
    counter: EMPTY_ENTRY_DRAFT,
  }

  for (const leg of rawLegs(transaction)) {
    slots[leg.role] = {
      accountId: leg.entry.account_id,
      assetId: leg.entry.asset_id,
      amountText: amountTextOf(leg.entry.amount),
      flow: leg.entry.amount < 0 ? "out" : "in",
      entryId: leg.entry.entry_id,
    }
  }

  const fees = (transaction.fees ?? []).map((fee, index) => ({
    key: `fee-existing-${String(index)}`,
    accountId: fee.account_id,
    assetId: fee.asset_id,
    amountText: amountTextOf(fee.amount),
    feeType: fee.fee_type,
    entryId: fee.entry_id,
  }))

  return {
    type: transaction.type,
    date: transaction.date,
    slots,
    categoryId: categoryIdOf(transaction),
    description: descriptionOf(transaction),
    counterparty: counterpartyOf(transaction) ?? "",
    originAssetId: originAssetIdOf(transaction),
    fees,
  }
}
