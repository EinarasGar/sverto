import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

import { useUserId } from "@/auth"
import { useAccounts } from "@/features/accounts/api"
import {
  assetQueryOptions,
  userAssetsQueryOptions,
} from "@/features/assets/api"
import { isTransactionTypeTag } from "@/lib/domain/transaction-types"
import type { AccountId, AssetId } from "@/lib/query"

import type { LedgerFilterToken } from "../api"

export interface ExploreSearch {
  // Comma lists: account ids, category ids and transaction type tags.
  readonly account?: string
  readonly asset?: number
  readonly excludeLiabilities?: boolean
  readonly category?: string
  readonly type?: string
  // Calendar days as YYYY-MM-DD, both inclusive.
  readonly from?: string
  readonly to?: string
  readonly q?: string
  readonly tx?: string
  readonly expand?: string
}

export type ExploreSearchPatch = {
  readonly [K in keyof ExploreSearch]?: ExploreSearch[K] | undefined
}

// `push` for anything that opens a surface, so Back closes it; `replace` for the rest, so
// Back is not a walk through every filter the user tried.
export type ExploreSearchHistory = "push" | "replace" | "back"

export type ExplorePatchSearch = (
  patch: ExploreSearchPatch,
  history?: ExploreSearchHistory
) => void

export function readKeys(value: string | undefined): ReadonlySet<string> {
  if (value === undefined) return new Set()
  return new Set(value.split(",").filter((key) => key !== ""))
}

export function writeKeys(keys: ReadonlySet<string>): string | undefined {
  if (keys.size === 0) return undefined
  return [...keys].join(",")
}

export interface TokenLabels {
  readonly accountName: (accountId: AccountId) => string | null
  readonly assetName: (assetId: AssetId) => string | null
}

export function buildLedgerTokens(
  search: ExploreSearch,
  labels: TokenLabels
): LedgerFilterToken[] {
  const tokens: LedgerFilterToken[] = []

  const text = search.q?.trim() ?? ""
  if (text !== "") tokens.push({ key: "text", value: text })

  for (const accountId of readKeys(search.account)) {
    tokens.push({
      key: "account",
      accountId,
      label: labels.accountName(accountId) ?? accountId,
    })
  }

  if (search.asset !== undefined) {
    tokens.push({
      key: "asset",
      assetId: search.asset,
      label: labels.assetName(search.asset) ?? String(search.asset),
      excludeLiabilities: search.excludeLiabilities === true,
    })
  }

  for (const id of readKeys(search.category)) {
    const categoryId = Number(id)
    if (Number.isInteger(categoryId)) {
      tokens.push({ key: "category", categoryId, label: id })
    }
  }

  for (const type of readKeys(search.type)) {
    if (isTransactionTypeTag(type)) tokens.push({ key: "type", type })
  }

  const from = dayBoundary(search.from, "start")
  const to = dayBoundary(search.to, "end")
  if (from !== null || to !== null) tokens.push({ key: "date", from, to })

  return tokens
}

// The first or last second of a calendar day, in the viewer's time zone, as unix seconds.
function dayBoundary(
  day: string | undefined,
  edge: "start" | "end"
): number | null {
  if (day === undefined) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (match === null) return null
  const [, year, month, date] = match
  const moment =
    edge === "start"
      ? new Date(Number(year), Number(month) - 1, Number(date))
      : new Date(Number(year), Number(month) - 1, Number(date), 23, 59, 59)
  const seconds = Math.floor(moment.getTime() / 1000)
  return Number.isFinite(seconds) ? seconds : null
}

export function useTokenLabels(assetId?: AssetId): TokenLabels {
  const userId = useUserId()
  const accounts = useAccounts(userId)
  const userAssets = useQuery({
    ...userAssetsQueryOptions(userId),
    enabled: assetId !== undefined,
  })
  const customAsset =
    assetId === undefined
      ? undefined
      : userAssets.data?.find((asset) => asset.assetId === assetId)
  const labelQuery = assetQueryOptions(assetId ?? 0)
  const marketAsset = useQuery({
    ...labelQuery,
    meta: { ...labelQuery.meta, suppressGlobalError: true },
    enabled:
      assetId !== undefined &&
      userAssets.isSuccess &&
      customAsset === undefined,
  })
  const byId = accounts.data?.byId
  const assetTicker =
    customAsset?.ticker ?? customAsset?.name ?? marketAsset.data?.ticker ?? null

  return useMemo(
    () => ({
      accountName: (accountId) => byId?.[accountId]?.name ?? null,
      assetName: () => assetTicker,
    }),
    [byId, assetTicker]
  )
}

export const CLEARED_SEARCH: Required<
  Record<keyof Omit<ExploreSearch, "tx" | "expand">, undefined>
> = {
  account: undefined,
  asset: undefined,
  excludeLiabilities: undefined,
  category: undefined,
  type: undefined,
  from: undefined,
  to: undefined,
  q: undefined,
}
