import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type { AccountId, AssetId } from "@/lib/query"

export type LedgerFilterToken =
  | { readonly key: "text"; readonly value: string }
  | {
      readonly key: "account"
      readonly accountId: AccountId
      readonly label: string
    }
  | {
      readonly key: "asset"
      readonly assetId: AssetId
      readonly label: string
      readonly excludeLiabilities?: boolean
    }
  | {
      readonly key: "category"
      readonly categoryId: number
      readonly label: string
    }
  | { readonly key: "type"; readonly type: TransactionTypeTag }
  // Unix seconds, both ends inclusive.
  | {
      readonly key: "date"
      readonly from: number | null
      readonly to: number | null
    }

export interface LedgerQueryPlan {
  readonly source: "combined" | "account" | "asset"
  readonly accountId: AccountId | null
  readonly assetId: AssetId | null
  readonly excludeLiabilities: boolean
  // Every account, category and type asked for when the filters combine. `accountId` is
  // the first account, which is all the per-account listing can take.
  readonly accountIds: readonly AccountId[]
  readonly categoryIds: readonly number[]
  readonly types: readonly TransactionTypeTag[]
  readonly dateFrom: number | null
  readonly dateTo: number | null
  readonly query: string | undefined
  readonly appliedTokens: readonly LedgerFilterToken[]
  readonly unsupportedTokens: readonly LedgerFilterToken[]
  readonly isFiltered: boolean
  readonly hasUnsupportedTokens: boolean
}

// The whole-ledger listing takes every filter together, and that is what `combine` asks
// for: several accounts, categories and types at once, with text and a date range. Without
// it an account or asset token goes to its own listing, which accepts a query param and
// never searches on it, so everything else is demoted there. Leaving out liabilities is
// only known to the per-asset listing, so that token keeps it even when combining.
export function planLedgerQuery(
  tokens: readonly LedgerFilterToken[] = [],
  options: { readonly combine?: boolean | undefined } = {}
): LedgerQueryPlan {
  const applied: LedgerFilterToken[] = []
  const unsupported: LedgerFilterToken[] = []
  let query: string | undefined
  let assetId: AssetId | null = null
  let excludeLiabilities = false
  const accountIds: AccountId[] = []
  const categoryIds: number[] = []
  const types: TransactionTypeTag[] = []
  let dateFrom: number | null = null
  let dateTo: number | null = null

  for (const token of tokens) {
    if (token.key === "asset" && assetId === null) {
      assetId = token.assetId
      excludeLiabilities = token.excludeLiabilities === true
    }
  }
  const firstAccount = tokens.find((token) => token.key === "account")

  const combining = options.combine === true && !excludeLiabilities
  const combined = combining || (firstAccount === undefined && assetId === null)
  let assetApplied = false
  let dateApplied = false

  for (const token of tokens) {
    switch (token.key) {
      case "text": {
        const value = token.value.trim()
        if (value === "") break
        if (combined && query === undefined) {
          query = value
          applied.push(token)
        } else {
          unsupported.push(token)
        }
        break
      }
      case "account":
        if (combining || accountIds.length === 0) {
          accountIds.push(token.accountId)
          applied.push(token)
        } else {
          unsupported.push(token)
        }
        break
      case "asset":
        if (assetApplied) {
          unsupported.push(token)
        } else {
          assetApplied = true
          applied.push(token)
        }
        break
      case "category":
        if (combining) {
          categoryIds.push(token.categoryId)
          applied.push(token)
        } else {
          unsupported.push(token)
        }
        break
      case "type":
        if (combining) {
          types.push(token.type)
          applied.push(token)
        } else {
          unsupported.push(token)
        }
        break
      case "date":
        if (token.from === null && token.to === null) break
        if (combining && !dateApplied) {
          dateApplied = true
          dateFrom = token.from
          dateTo = token.to
          applied.push(token)
        } else {
          unsupported.push(token)
        }
        break
    }
  }

  return {
    source: combined ? "combined" : assetId !== null ? "asset" : "account",
    accountId: accountIds[0] ?? null,
    assetId,
    excludeLiabilities,
    accountIds,
    categoryIds,
    types,
    dateFrom,
    dateTo,
    query,
    appliedTokens: applied,
    unsupportedTokens: unsupported,
    isFiltered: applied.length > 0 || unsupported.length > 0,
    hasUnsupportedTokens: unsupported.length > 0,
  }
}
