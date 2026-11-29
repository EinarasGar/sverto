import { isValid, parse, startOfDay } from "date-fns"

import type { CreatePropertyRequest, PropertyKind } from "@/api"
import {
  NAME_REQUIRED,
  parseSharePercent,
  sharePercentToFraction,
} from "@/features/accounts/account-form"
import { isoDay } from "@/features/transactions/editor/date-input"
import { parseMoney } from "@/features/transactions/editor/money"
import { interpretFieldMessage, normalizeError } from "@/lib/errors"

export const VALUE_REQUIRED = "Enter today's value, above zero."
export const PRICE_REQUIRED = "Enter the price paid, above zero."
export const DATE_REQUIRED = "Enter a date."

export interface PropertyFormState {
  readonly kind: PropertyKind
  readonly name: string
  readonly currencyAssetId: number | null
  readonly value: string
  readonly sharePercent: string
  readonly boughtOn: string
  readonly price: string
  readonly loanAccountIds: readonly string[]
}

export type PropertyFieldErrors = Partial<Record<string, string>>

export interface PropertyFormValidation {
  readonly payload: CreatePropertyRequest | null
  readonly fieldErrors: PropertyFieldErrors
}

export function isoDayToSeconds(day: string): number | null {
  const parsed = parse(day, "yyyy-MM-dd", new Date())
  return isValid(parsed)
    ? Math.floor(startOfDay(parsed).getTime() / 1000)
    : null
}

export function emptyPropertyForm(
  currencyAssetId: number | null,
  now: Date
): PropertyFormState {
  return {
    kind: "real_estate",
    name: "",
    currencyAssetId,
    value: "",
    sharePercent: "100",
    boughtOn: isoDay(now),
    price: "",
    loanAccountIds: [],
  }
}

export function positiveAmount(text: string): number | null {
  const amount = parseMoney(text)
  return amount !== null && amount > 0 ? amount : null
}

export function isBoughtBeforeToday(boughtOn: string, now: Date): boolean {
  const date = isoDayToSeconds(boughtOn)
  return date !== null && date * 1000 < startOfDay(now).getTime()
}

export function validatePropertyForm(
  state: PropertyFormState,
  now: Date
): PropertyFormValidation {
  const fieldErrors: PropertyFieldErrors = {}

  const name = state.name.trim()
  if (name === "") fieldErrors.name = NAME_REQUIRED

  if (state.currencyAssetId === null) {
    fieldErrors.currency_asset_id = "Choose a currency."
  }

  const share = parseSharePercent(state.sharePercent)
  if (share.error !== null) fieldErrors.ownership_share = share.error

  const boughtOn = isoDayToSeconds(state.boughtOn)
  if (boughtOn === null) fieldErrors["purchase.date"] = DATE_REQUIRED

  const price = positiveAmount(state.price)
  if (price === null) fieldErrors["purchase.price"] = PRICE_REQUIRED

  const earlier = isBoughtBeforeToday(state.boughtOn, now)
  const value = earlier ? positiveAmount(state.value) : price
  if (earlier && value === null) fieldErrors.value = VALUE_REQUIRED

  if (
    Object.keys(fieldErrors).length > 0 ||
    boughtOn === null ||
    price === null ||
    value === null ||
    share.percent === null ||
    state.currencyAssetId === null
  ) {
    return { payload: null, fieldErrors }
  }

  return {
    payload: {
      kind: state.kind,
      name,
      currency_asset_id: state.currencyAssetId,
      ownership_share: sharePercentToFraction(share.percent),
      value,
      ...(earlier ? { purchase: { date: boughtOn, price } } : {}),
      loan_account_ids: [...state.loanAccountIds],
    },
    fieldErrors: {},
  }
}

const FORM_FIELDS = new Set([
  "name",
  "currency_asset_id",
  "value",
  "ownership_share",
  "purchase",
  "purchase.date",
  "purchase.price",
])

export interface PropertyServerErrors {
  readonly fieldErrors: PropertyFieldErrors
  readonly formError: string | null
}

export function propertyServerErrors(
  error: unknown,
  name: string
): PropertyServerErrors {
  const normalized = normalizeError(error)
  if (normalized.kind === "conflict" && normalized.message.includes(name)) {
    return { fieldErrors: { name: normalized.message }, formError: null }
  }
  if (normalized.kind !== "validation" || normalized.fieldErrors.length === 0) {
    return { fieldErrors: {}, formError: normalized.message }
  }
  const fieldErrors: PropertyFieldErrors = {}
  const unplaced: string[] = []
  for (const fieldError of normalized.fieldErrors) {
    const message = interpretFieldMessage(fieldError.message).message
    if (FORM_FIELDS.has(fieldError.field)) {
      fieldErrors[fieldError.field] ??= message
    } else {
      unplaced.push(message)
    }
  }
  return {
    fieldErrors,
    formError: unplaced.length === 0 ? null : unplaced.join(" "),
  }
}
