import type {
  CounterpartySide,
  TransactionTypeTag,
} from "@/lib/domain/transaction-types"

export const NEW_TRANSACTION = "New transaction"

export const EDIT_TRANSACTION = "Edit transaction"

export const TYPE_LABEL = "Type"

// One line per type, said the same way for all fifteen: what happened, for someone
// deciding between two names.
export const TYPE_HINTS: Readonly<Record<TransactionTypeTag, string>> = {
  regular: "Spending or a refund, with a category",
  account_fees: "A service or platform charge",
  interest: "Interest an account earned or was charged",
  cash_transfer_in: "Salary and other money from outside",
  cash_transfer_out: "Money leaving for somewhere you do not track",
  cash_balance_transfer: "Money between two of your accounts",
  currency_exchange: "One currency converted into another",
  asset_transfer_in: "Units arriving from outside",
  asset_transfer_out: "Units leaving for somewhere you do not track",
  asset_balance_transfer: "Units between two of your accounts",
  asset_purchase: "Cash for units of an asset",
  asset_sale: "Units of an asset for cash",
  asset_trade: "One asset swapped for another",
  cash_dividend: "A holding paying out in cash",
  asset_dividend: "A holding paying out in units",
}

export const CANCEL = "Cancel"
export const SAVE_CREATE = "Save transaction"
export const SAVE_EDIT = "Save changes"
export const KEEP_OPEN = "Keep open to add another"
export const SAVE_SHORTCUTS = "Meta+Enter Control+Enter"

export const LOADING_TRANSACTION = "Loading transaction"

export const ACCOUNT_LABEL = "Account"
export const ACCOUNT_PLACEHOLDER = "Search accounts"
export const CURRENCY_LABEL = "Currency"
export const CURRENCY_PLACEHOLDER = "Search"
export const ASSET_LABEL = "Asset"
export const ASSET_PLACEHOLDER = "Search assets"
export const ASSET_EMPTY = "No assets match."
export const AMOUNT_LABEL = "Amount"
export const UNITS_LABEL = "Units"
export const GIVEN_LEGEND = "Given"
export const RECEIVED_LEGEND = "Received"
export const DIRECTION_LABEL = "Direction"

export function directionLabels(type: TransactionTypeTag): {
  out: string
  in: string
} {
  return type === "interest"
    ? { out: "Charged", in: "Earned" }
    : { out: "Expense", in: "Income" }
}

export const CATEGORY_LABEL = "Category"
export const CATEGORY_PLACEHOLDER = "Search categories"
export const DESCRIPTION_LABEL = "Description"
export const DESCRIPTION_PLACEHOLDER = "Optional"
export const DESCRIPTION_MAX = 500
export const PAID_BY_LABEL = "Paid by"
export const COUNTERPARTY_MAX = 500
export const COUNTERPARTY_PLACEHOLDERS: Readonly<
  Record<CounterpartySide, string>
> = {
  from: "Who sent it",
  to: "Who received it",
}
export const DATE_LABEL = "Date"
export const UNIT_PRICE_LABEL = "Unit price"
export const RATE_LABEL = "Rate"
export const LATEST_PRICE = "latest price"

export function priceOn(day: string): string {
  return `price on ${day}`
}

export const FEE_KIND_LABEL = "Kind"
export const ADD_FEE = "Add fee"
export const REMOVE_FEE = "Remove fee"

// Numbered only once there is a second fee to tell it from.
export function feeLegend(position: number, count: number): string {
  return count > 1 ? `Fee ${String(position)}` : "Fee"
}

export function ratePer(numerator: string, denominator: string): string {
  return `${numerator} per ${denominator}`
}

export const DISCARD_TITLE = "Discard changes?"
export const DISCARD_BODY = "What you entered will be lost."
export const DISCARD_CONFIRM = "Discard changes"

export const CREATED_TITLE = "Transaction saved"
export const UNDO = "Undo"
export const CREATE_UNDONE_TITLE = "Transaction deleted"
export const UPDATED_TITLE = "Changes saved"
