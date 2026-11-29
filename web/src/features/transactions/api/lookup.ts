import type { MetadataLookupTables } from "@/api"
import type { AccountRef, AssetRef, Category } from "@/lib/domain/refs"
import {
  toAccountRef,
  toAssetRef,
  toCategory,
  unresolvedAccountRef,
  unresolvedAssetRef,
} from "@/lib/domain/refs"
import type { AccountId, AssetId, CategoryId } from "@/lib/query"

import type { LedgerRow } from "./types"

export interface LookupIndex {
  readonly accounts: ReadonlyMap<AccountId, AccountRef>
  readonly assets: ReadonlyMap<AssetId, AssetRef>
  readonly categories: ReadonlyMap<CategoryId, Category>
  readonly categoriesProvided: boolean
}

export const EMPTY_LOOKUP: LookupIndex = {
  accounts: new Map(),
  assets: new Map(),
  categories: new Map(),
  categoriesProvided: false,
}

export function toLookupIndex(tables: MetadataLookupTables): LookupIndex {
  const accounts = new Map<AccountId, AccountRef>()
  for (const account of tables.accounts) {
    accounts.set(account.account_id, toAccountRef(account))
  }

  const assets = new Map<AssetId, AssetRef>()
  for (const asset of tables.assets) {
    assets.set(asset.asset_id, toAssetRef(asset))
  }

  const categories = new Map<CategoryId, Category>()
  for (const category of tables.categories ?? []) {
    categories.set(category.id, toCategory(category))
  }

  return {
    accounts,
    assets,
    categories,
    categoriesProvided: tables.categories !== undefined,
  }
}

// Later pages win: keeping the first observation let a sparse lookup row shadow a richer
// one forever.
export function mergeLookupIndexes(
  indexes: readonly LookupIndex[]
): LookupIndex {
  const accounts = new Map<AccountId, AccountRef>()
  const assets = new Map<AssetId, AssetRef>()
  const categories = new Map<CategoryId, Category>()
  let categoriesProvided = false

  for (const index of indexes) {
    for (const [id, account] of index.accounts) accounts.set(id, account)
    for (const [id, asset] of index.assets) assets.set(id, asset)
    for (const [id, category] of index.categories) categories.set(id, category)
    if (index.categoriesProvided) categoriesProvided = true
  }

  return { accounts, assets, categories, categoriesProvided }
}

// The server's lookup tables leave out a cash dividend's origin asset, so a dividend is named
// only while another loaded row carries that asset; a delete or refetch can take it away.
export function missingDividendOrigins(
  rows: readonly LedgerRow[],
  lookup: LookupIndex
): AssetId[] {
  const missing = new Set<AssetId>()
  for (const row of rows.flatMap((row) =>
    row.kind === "group" ? row.children : [row]
  )) {
    if (
      row.raw.type === "cash_dividend" &&
      !lookup.assets.has(row.raw.origin_asset_id)
    ) {
      missing.add(row.raw.origin_asset_id)
    }
  }
  return [...missing]
}

export function withAssets(
  lookup: LookupIndex,
  assets: readonly AssetRef[]
): LookupIndex {
  if (assets.length === 0) return lookup
  const merged = new Map(lookup.assets)
  for (const asset of assets) merged.set(asset.assetId, asset)
  return { ...lookup, assets: merged }
}

export function resolveAsset(lookup: LookupIndex, assetId: AssetId): AssetRef {
  return lookup.assets.get(assetId) ?? unresolvedAssetRef(assetId)
}

export function resolveAccount(
  lookup: LookupIndex,
  accountId: AccountId
): AccountRef {
  return lookup.accounts.get(accountId) ?? unresolvedAccountRef(accountId)
}
