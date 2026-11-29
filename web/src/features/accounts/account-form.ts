import type {
  AccountIdentifier,
  AccountIdentifierKind,
  UpdateAccount,
} from "@/api"
import { AccountIdentifierKind as IdentifierKind } from "@/api"
import { interpretFieldMessage, normalizeError } from "@/lib/errors"

import type { AccountDetail } from "./api"

const ACCOUNT_NAME_MAX_LENGTH = 200

export const IDENTIFIER_KINDS = [
  IdentifierKind.CardLast4,
  IdentifierKind.AccountNumber,
  IdentifierKind.Iban,
] as const

export const IDENTIFIER_KIND_LABELS: Record<AccountIdentifierKind, string> = {
  card_last4: "Card ending",
  account_number: "Account number",
  iban: "IBAN",
}

export const IDENTIFIER_KIND_PLACEHOLDERS: Record<
  AccountIdentifierKind,
  string
> = {
  card_last4: "4291",
  account_number: "12345678",
  iban: "GB29 NWBK 6016 1331 9268 19",
}

export const NAME_REQUIRED = "Enter a name."
const NAME_TOO_LONG = "Use 200 characters or fewer."
const TYPE_REQUIRED = "Choose an account type."
const LIQUIDITY_REQUIRED = "Choose a liquidity type."
export const SHARE_REQUIRED = "Enter a share."
export const SHARE_INVALID = "Enter a share above 0, up to 100."
const IDENTIFIER_REQUIRED = "Enter a value or remove this row."
const IDENTIFIER_DUPLICATE = "This identifier is already listed."

const IDENTIFIER_MESSAGES: Record<AccountIdentifierKind, string> = {
  card_last4: "A card ending is exactly 4 digits.",
  account_number: "An account number is 4 to 34 digits.",
  iban: "An IBAN is 15 to 34 characters: 2 letters, 2 digits, then letters or digits.",
}

export interface IdentifierDraft {
  readonly key: string
  readonly kind: AccountIdentifierKind
  readonly value: string
}

export interface AccountFormState {
  readonly name: string
  readonly accountTypeId: number | null
  readonly liquidityTypeId: number | null
  readonly sharePercent: string
  readonly identifiers: readonly IdentifierDraft[]
}

export type AccountFieldErrors = Readonly<Record<string, readonly string[]>>

export interface AccountFormValidation {
  readonly ok: boolean
  readonly payload: UpdateAccount | null
  readonly fieldErrors: AccountFieldErrors
}

export interface AccountServerErrors {
  readonly fieldErrors: AccountFieldErrors
  readonly formErrors: readonly string[]
}

let identifierSeq = 0

export function identifierKey(): string {
  identifierSeq += 1
  return `identifier-${String(identifierSeq)}`
}

export function newIdentifierDraft(
  kind: AccountIdentifierKind = IdentifierKind.CardLast4
): IdentifierDraft {
  return { key: identifierKey(), kind, value: "" }
}

export function normaliseIdentifierValue(
  kind: AccountIdentifierKind,
  raw: string
): string {
  if (kind === IdentifierKind.CardLast4) return raw.trim()
  if (kind === IdentifierKind.AccountNumber) return raw.replace(/\D/g, "")
  return raw.replace(/\s/g, "").toUpperCase()
}

export function identifierValueError(
  kind: AccountIdentifierKind,
  value: string
): string | null {
  if (value === "") return IDENTIFIER_REQUIRED
  if (kind === IdentifierKind.CardLast4) {
    return /^\d{4}$/.test(value) ? null : IDENTIFIER_MESSAGES.card_last4
  }
  if (kind === IdentifierKind.AccountNumber) {
    return /^\d{4,34}$/.test(value) ? null : IDENTIFIER_MESSAGES.account_number
  }
  return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(value)
    ? null
    : IDENTIFIER_MESSAGES.iban
}

export interface SharePercentParse {
  readonly percent: number | null
  readonly error: string | null
}

export function parseSharePercent(raw: string): SharePercentParse {
  const cleaned = raw.trim().replace(/%$/, "").replace(",", ".").trim()
  if (cleaned === "") return { percent: null, error: SHARE_REQUIRED }
  const percent = /^\d*\.?\d*$/.test(cleaned) ? Number(cleaned) : Number.NaN
  if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
    return { percent: null, error: SHARE_INVALID }
  }
  return { percent, error: null }
}

// Six decimals keeps 33.3% at 0.333 rather than 0.33299999999999996.
export function sharePercentToFraction(percent: number): number {
  return Number((percent / 100).toFixed(6))
}

export function formatSharePercent(fraction: number): string {
  return String(Number((fraction * 100).toFixed(4)))
}

export function emptyAccountForm(defaults: {
  accountTypeId?: number | null
  liquidityTypeId?: number | null
  name?: string
  identifiers?: readonly IdentifierDraft[]
}): AccountFormState {
  return {
    name: defaults.name ?? "",
    accountTypeId: defaults.accountTypeId ?? null,
    liquidityTypeId: defaults.liquidityTypeId ?? null,
    sharePercent: "100",
    identifiers: defaults.identifiers ?? [],
  }
}

export function accountFormFromDetail(detail: AccountDetail): AccountFormState {
  return {
    name: detail.name,
    accountTypeId: detail.accountTypeId,
    liquidityTypeId: detail.liquidityTypeId,
    sharePercent: formatSharePercent(detail.ownershipShare),
    identifiers: detail.identifiers.map((identifier) => ({
      key: identifierKey(),
      kind: identifier.kind,
      value: identifier.value,
    })),
  }
}

function push(
  target: Record<string, string[]>,
  field: string,
  message: string
): void {
  const bucket = target[field]
  if (bucket === undefined) target[field] = [message]
  else if (!bucket.includes(message)) bucket.push(message)
}

export function validateAccountForm(
  state: AccountFormState
): AccountFormValidation {
  const fieldErrors: Record<string, string[]> = {}

  const name = state.name.trim()
  if (name === "") push(fieldErrors, "name", NAME_REQUIRED)
  else if (name.length > ACCOUNT_NAME_MAX_LENGTH) {
    push(fieldErrors, "name", NAME_TOO_LONG)
  }

  if (state.accountTypeId === null)
    push(fieldErrors, "account_type", TYPE_REQUIRED)
  if (state.liquidityTypeId === null) {
    push(fieldErrors, "liquidity_type", LIQUIDITY_REQUIRED)
  }

  const share = parseSharePercent(state.sharePercent)
  if (share.error !== null) push(fieldErrors, "ownership_share", share.error)

  const identifiers: AccountIdentifier[] = []
  const seen = new Set<string>()
  state.identifiers.forEach((draft, index) => {
    const value = normaliseIdentifierValue(draft.kind, draft.value)
    const error = identifierValueError(draft.kind, value)
    if (error !== null) {
      push(fieldErrors, `identifiers[${String(index)}].value`, error)
      return
    }
    const fingerprint = `${draft.kind}:${value}`
    if (seen.has(fingerprint)) {
      push(fieldErrors, `identifiers[${String(index)}]`, IDENTIFIER_DUPLICATE)
      return
    }
    seen.add(fingerprint)
    identifiers.push({ kind: draft.kind, value })
  })

  const ok = Object.keys(fieldErrors).length === 0
  if (
    !ok ||
    state.accountTypeId === null ||
    state.liquidityTypeId === null ||
    share.percent === null
  ) {
    return { ok: false, payload: null, fieldErrors }
  }

  return {
    ok: true,
    payload: {
      name,
      account_type: state.accountTypeId,
      liquidity_type: state.liquidityTypeId,
      ownership_share: sharePercentToFraction(share.percent),
      identifiers,
    },
    fieldErrors: {},
  }
}

const FORM_LEVEL_FIELDS = new Set(["query", "transaction"])

// The request flattens the name into the body, so a rejected name arrives as
// `field: "body"`; the only other flattened member is the type id, which the form takes
// from the server's own list, so a readable `body` message belongs on the name.
export function accountServerErrors(
  error: unknown,
  name: string
): AccountServerErrors {
  const normalized = normalizeError(error)
  if (normalized.kind === "conflict" && normalized.message.includes(name)) {
    return { fieldErrors: { name: [normalized.message] }, formErrors: [] }
  }
  if (normalized.kind !== "validation" || normalized.fieldErrors.length === 0) {
    return { fieldErrors: {}, formErrors: [normalized.message] }
  }

  const fieldErrors: Record<string, string[]> = {}
  const formErrors: string[] = []

  for (const fieldError of normalized.fieldErrors) {
    const interpreted = interpretFieldMessage(fieldError.message)
    const field =
      fieldError.field === "body" && interpreted.presentable
        ? "name"
        : fieldError.field

    if (field === "body" || FORM_LEVEL_FIELDS.has(field)) {
      if (!formErrors.includes(interpreted.message)) {
        formErrors.push(interpreted.message)
      }
      continue
    }
    push(fieldErrors, field, interpreted.message)
  }

  return { fieldErrors, formErrors }
}

export function identifierRowErrors(
  errors: AccountFieldErrors,
  index: number
): readonly string[] {
  return [
    ...(errors[`identifiers[${String(index)}].value`] ?? []),
    ...(errors[`identifiers[${String(index)}]`] ?? []),
  ]
}
