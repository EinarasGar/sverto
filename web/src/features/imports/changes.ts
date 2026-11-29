import type {
  IdentifiableStagedTransaction,
  ImportAnswer,
  ImportBalanceCheck,
  ImportItemVerbOverride,
  RequiredIdentifiableTransaction,
} from "@/api"
import type {
  LedgerTransactionRow,
  LookupIndex,
} from "@/features/transactions/api"
import { toTransactionRow } from "@/features/transactions/api"
import type { AssetRef } from "@/lib/domain/refs"
import { accountLabel, isCurrencyAsset } from "@/lib/domain/refs"
import { formatMoney, MINUS } from "@/lib/format"

export type PinItems = (
  itemIds: readonly string[],
  verb: ImportItemVerbOverride,
  candidateId?: string
) => Promise<void>

export type AnswerAsk = (askKey: string, answer: ImportAnswer) => Promise<void>

export function ledgerRow(
  item: IdentifiableStagedTransaction,
  lookup: LookupIndex
): LedgerTransactionRow {
  return toTransactionRow(
    item.transaction as RequiredIdentifiableTransaction,
    lookup
  )
}

export function accountNames(
  lookup: LookupIndex,
  accountIds: readonly string[]
): string {
  return accountIds
    .map((accountId) => {
      const account = lookup.accounts.get(accountId)
      return account === undefined ? "another account" : accountLabel(account)
    })
    .join(", ")
}

export function notOnStatementAnswer(choice: "delete" | "keep"): ImportAnswer {
  const answer = { kind: "not_on_statement", choice }
  return answer as ImportAnswer
}

export function isUndecidedStart(item: IdentifiableStagedTransaction): boolean {
  return item.kind === "starting_balance" && !item.verb_locked
}

export function signedQuantity(quantity: string): string {
  return quantity.replace(/^-/, MINUS)
}

const WHOLE_PENCE = /^-?\d+(\.\d{1,2})?$/

// Balances arrive as exact decimal strings. A currency amount no finer than its pence is
// drawn as money; anything finer keeps every digit the server sent.
export function quantityText(
  quantity: string,
  asset: AssetRef | undefined
): string {
  const ticker = asset?.ticker ?? ""
  if (
    asset !== undefined &&
    isCurrencyAsset(asset) &&
    WHOLE_PENCE.test(quantity)
  ) {
    return formatMoney(Number(quantity), { currency: ticker })
  }
  return `${signedQuantity(quantity)} ${ticker}`.trim()
}

export type VerbCounts = Record<IdentifiableStagedTransaction["verb"], number>

export function verbCounts(
  items: readonly IdentifiableStagedTransaction[]
): VerbCounts {
  const counts: VerbCounts = { add: 0, amend: 0, delete: 0, skip: 0 }
  for (const item of items) counts[item.verb] += 1
  return counts
}

export function hasRefusal(item: IdentifiableStagedTransaction): boolean {
  return item.amend_refusal !== null && item.amend_refusal !== undefined
}

// Moves to a part of the page that still needs a decision, and into its first control.
export function goToPart(id: string): void {
  const part = document.getElementById(id)
  part?.scrollIntoView({ behavior: "smooth", block: "start" })
  part?.querySelector<HTMLElement>("button, input")?.focus({
    preventScroll: true,
  })
}

export const DUPLICATES_ID = "import-duplicates"
export const STARTING_BALANCES_ID = "import-starting-balances"
export const TRANSACTIONS_ID = "import-transactions"

export function isOff(check: ImportBalanceCheck): boolean {
  return (
    Number(check.starting_off_by) !== 0 ||
    Number(check.final_off_by) !== 0 ||
    check.changes.length > 0
  )
}
