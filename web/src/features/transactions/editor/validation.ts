import type { TransactionInput } from "@/api"
import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import { validateTransactionInputOfType } from "@/lib/domain/transaction-types"
import { normalizeError, toFormErrors } from "@/lib/errors"

import { buildCandidate } from "./candidate"
import type { EditorDraft } from "./draft"
import { isBlankAmount, magnitudeOf, signedAmountOf } from "./draft"
import type { EditorTypeView } from "./layout"

export const MISSING_ACCOUNT = "Choose an account."
export const MISSING_ASSET = "Choose an asset."
export const MISSING_CURRENCY = "Choose a currency."
export const MISSING_AMOUNT = "Enter an amount."
export const UNREADABLE_AMOUNT = "Enter a number."
export const ZERO_AMOUNT = "Enter more than zero."
export const MISSING_CATEGORY = "Choose a category."
export const MISSING_DATE = "Enter a date."
export const DESCRIPTION_TOO_LONG =
  "Keep the description to 500 characters or fewer."
export const COUNTERPARTY_TOO_LONG = "This name is too long. Shorten it."

const TEXT_LENGTH_MESSAGE = "Must be between 1 and 500 characters."

// The raw strings mirror the server's validation, so both sides are rewritten here.
const DISPLAY_BY_ENDING: readonly (readonly [string, string])[] = [
  ["must reference different accounts.", "Choose two different accounts."],
  ["must reference the same account.", "Both sides must use the same account."],
  ["must reference the same asset.", "Both sides must use the same currency."],
  ["must have equal magnitude.", "Both sides must be the same amount."],
  ["Must be a positive value.", ZERO_AMOUNT],
  ["Must be a negative value.", ZERO_AMOUNT],
  ["Must not be zero.", ZERO_AMOUNT],
  [TEXT_LENGTH_MESSAGE, DESCRIPTION_TOO_LONG],
]

function displayMessage(message: string, field?: string): string {
  if (field === "counterparty" && message.endsWith(TEXT_LENGTH_MESSAGE)) {
    return COUNTERPARTY_TOO_LONG
  }
  const match = DISPLAY_BY_ENDING.find(([ending]) => message.endsWith(ending))
  return match === undefined ? message : match[1]
}

function displayErrors(errors: EditorFieldErrors): EditorFieldErrors {
  const shown: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(errors)) {
    for (const message of messages) {
      add(shown, field, displayMessage(message, field))
    }
  }
  return shown
}

export type EditorFieldErrors = Readonly<Record<string, readonly string[]>>

export interface EditorValidation {
  readonly ok: boolean
  readonly value: TransactionInput | null
  readonly fieldErrors: EditorFieldErrors
  readonly formErrors: readonly string[]
}

function add(
  target: Record<string, string[]>,
  field: string,
  message: string
): void {
  const bucket = target[field]
  if (bucket === undefined) target[field] = [message]
  else if (!bucket.includes(message)) bucket.push(message)
}

// Runs ahead of the schema so an untouched control gets a sentence, not a type error.
export function missingFieldErrors(
  view: EditorTypeView,
  draft: EditorDraft
): Record<string, string[]> {
  const errors: Record<string, string[]> = {}

  if (draft.date === null) add(errors, "date", MISSING_DATE)
  if (view.showsCategory && draft.categoryId === null) {
    add(errors, "category_id", MISSING_CATEGORY)
  }
  if (view.showsOriginAsset && draft.originAssetId === null) {
    add(errors, "origin_asset_id", MISSING_ASSET)
  }

  for (const slot of view.slots) {
    const entry = draft.slots[slot.key]
    const field = slot.shape.field
    if (entry.accountId === null)
      add(errors, `${field}.account_id`, MISSING_ACCOUNT)
    if (entry.assetId === null) {
      add(
        errors,
        `${field}.asset_id`,
        slot.currencyOnly ? MISSING_CURRENCY : MISSING_ASSET
      )
    }
    if (magnitudeOf(entry) === 0) {
      add(errors, `${field}.amount`, ZERO_AMOUNT)
    } else if (signedAmountOf(slot.shape, entry) === undefined) {
      add(
        errors,
        `${field}.amount`,
        isBlankAmount(entry) ? MISSING_AMOUNT : UNREADABLE_AMOUNT
      )
    }
  }

  draft.fees.forEach((fee, index) => {
    if (fee.accountId === null) {
      add(errors, `fees[${String(index)}].account_id`, MISSING_ACCOUNT)
    }
    if (fee.assetId === null) {
      add(errors, `fees[${String(index)}].asset_id`, MISSING_CURRENCY)
    }
    const magnitude = magnitudeOf(fee)
    if (magnitude === null || magnitude === 0) {
      add(
        errors,
        `fees[${String(index)}].amount`,
        magnitude === 0
          ? ZERO_AMOUNT
          : isBlankAmount(fee)
            ? MISSING_AMOUNT
            : UNREADABLE_AMOUNT
      )
    }
  })

  return errors
}

export function validateDraft(
  view: EditorTypeView,
  draft: EditorDraft
): EditorValidation {
  const type: TransactionTypeTag = view.type
  const missing = missingFieldErrors(view, draft)
  const result = validateTransactionInputOfType(
    type,
    buildCandidate(type, draft)
  )

  if (result.ok && Object.keys(missing).length === 0) {
    return { ok: true, value: result.value, fieldErrors: {}, formErrors: [] }
  }

  const fieldErrors: Record<string, string[]> = { ...missing }
  if (!result.ok) {
    for (const issue of result.issues) {
      if (missing[issue.field] !== undefined) continue
      add(fieldErrors, issue.field, issue.message)
    }
  }

  return {
    ok: false,
    value: null,
    fieldErrors: displayErrors(fieldErrors),
    formErrors: [],
  }
}

export interface ServerErrors {
  readonly fieldErrors: EditorFieldErrors
  readonly formErrors: readonly string[]
}

export const SHAPE_REJECTED =
  "This transaction was rejected. Check the amounts, accounts and assets, then save again."

// Server field paths are the client schema's paths, so they attach to the same controls.
// The rule messages are matched on the raw text: the shared mapper would replace them
// with a generic sentence because they name wire fields.
export function serverErrors(error: unknown): ServerErrors {
  if (error === null || error === undefined) {
    return { fieldErrors: {}, formErrors: [] }
  }
  const form = toFormErrors(error, {
    fieldMessages: { transaction: SHAPE_REJECTED },
  })
  const normalized = normalizeError(error)
  if (normalized.kind !== "validation") {
    return { fieldErrors: {}, formErrors: form.formErrors }
  }

  const fieldErrors: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(form.fieldErrors)) {
    const raws = normalized.fieldErrors
      .filter((entry) => entry.field === field)
      .map((entry) => entry.message.trim())
    const known = raws.filter((raw) => displayMessage(raw, field) !== raw)
    for (const message of known.length > 0 ? known : messages) {
      add(fieldErrors, field, displayMessage(message, field))
    }
  }

  return {
    fieldErrors,
    formErrors: form.formErrors.map((message) => displayMessage(message)),
  }
}

export interface PartitionedErrors {
  readonly fieldErrors: EditorFieldErrors
  readonly messages: readonly string[]
}

export function renderedFieldPaths(
  view: EditorTypeView,
  feeCount: number
): readonly string[] {
  const paths = ["date"]
  if (view.showsCategory) paths.push("category_id")
  if (view.showsDescription) paths.push("description")
  if (view.counterpartySide !== null) paths.push("counterparty")
  if (view.showsOriginAsset) paths.push("origin_asset_id")
  for (const slot of view.slots) {
    const field = slot.shape.field
    paths.push(`${field}.account_id`, `${field}.asset_id`, `${field}.amount`)
  }
  for (let index = 0; index < feeCount; index += 1) {
    const fee = `fees[${String(index)}]`
    paths.push(`${fee}.account_id`, `${fee}.asset_id`, `${fee}.amount`)
  }
  return paths
}

// An error whose field has no control on screen goes to the form alert, so a refused
// save never looks like it did nothing.
export function partitionErrors(
  fieldErrors: EditorFieldErrors,
  rendered: readonly string[]
): PartitionedErrors {
  const attached: Record<string, string[]> = {}
  const messages: string[] = []

  for (const [field, fieldMessages] of Object.entries(fieldErrors)) {
    if (rendered.includes(field)) {
      attached[field] = [...fieldMessages]
      continue
    }
    for (const message of fieldMessages) {
      if (!messages.includes(message)) messages.push(message)
    }
  }

  return { fieldErrors: attached, messages }
}

export function mergeFieldErrors(
  ...sources: readonly EditorFieldErrors[]
): EditorFieldErrors {
  const merged: Record<string, string[]> = {}
  for (const source of sources) {
    for (const [field, messages] of Object.entries(source)) {
      for (const message of messages) add(merged, field, message)
    }
  }
  return merged
}
