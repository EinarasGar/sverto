import type {
  AccountAccountAccountTypeIdWithId,
  AssetAssetRequiredAssetTypeIdWithId,
  AssetPairInfo,
  CategoryRequiredCategoryTypeIdWithId,
} from "@/api"
import type {
  AccountId,
  AssetId,
  CategoryId,
  CategoryTypeId,
} from "@/lib/query"

import type { AccountClass } from "./accounts"
import { classifyAccountType, isLiabilityClass } from "./accounts"

export const CURRENCY_ASSET_TYPE_ID = 1
const REAL_ESTATE_ASSET_TYPE_ID = 8
const VEHICLES_ASSET_TYPE_ID = 9

// Nullable: a ledger row can name an asset its lookup table never carried, and pair
// endpoints return no asset type. Print one only through `assetLabel`.
export interface AssetRef {
  readonly assetId: AssetId
  readonly ticker: string | null
  readonly name: string | null
  readonly assetTypeId: number | null
}

export interface AccountRef {
  readonly accountId: AccountId
  readonly name: string | null
  readonly accountTypeId: number | null
  readonly accountClass: AccountClass
  readonly isLiability: boolean
}

export interface Category {
  readonly id: CategoryId
  readonly name: string
  readonly icon: string
  readonly typeId: CategoryTypeId
  readonly isGlobal: boolean
  readonly isSystem: boolean
}

export type AssetRefIndex = Record<AssetId, AssetRef | undefined>
export type AccountRefIndex = Record<AccountId, AccountRef | undefined>

export function toAssetRef(row: AssetAssetRequiredAssetTypeIdWithId): AssetRef {
  return {
    assetId: row.asset_id,
    ticker: row.ticker,
    name: row.name,
    assetTypeId: row.asset_type,
  }
}

export function toAssetPairRef(row: AssetPairInfo): AssetRef {
  return {
    assetId: row.asset_id,
    ticker: row.ticker,
    name: row.name,
    assetTypeId: null,
  }
}

// Lookup tables carry the numeric account type only, so the name-first guard cannot
// fire here and a re-seeded id would reclassify silently.
export function toAccountRef(
  row: AccountAccountAccountTypeIdWithId
): AccountRef {
  const accountClass = classifyAccountType({ id: row.account_type })
  return {
    accountId: row.account_id,
    name: row.name,
    accountTypeId: row.account_type,
    accountClass,
    isLiability: isLiabilityClass(accountClass),
  }
}

export function toCategory(
  raw: CategoryRequiredCategoryTypeIdWithId
): Category {
  return {
    id: raw.id,
    name: raw.category,
    icon: raw.icon,
    typeId: raw.category_type,
    isGlobal: raw.is_global,
    isSystem: raw.is_system,
  }
}

export function unresolvedAssetRef(assetId: AssetId): AssetRef {
  return { assetId, ticker: null, name: null, assetTypeId: null }
}

export function unresolvedAccountRef(accountId: AccountId): AccountRef {
  const accountClass = classifyAccountType(null)
  return {
    accountId,
    name: null,
    accountTypeId: null,
    accountClass,
    isLiability: isLiabilityClass(accountClass),
  }
}

export function indexAssets(
  rows: readonly AssetAssetRequiredAssetTypeIdWithId[]
): AssetRefIndex {
  const index: AssetRefIndex = {}
  for (const row of rows) index[row.asset_id] = toAssetRef(row)
  return index
}

export function indexAccounts(
  rows: readonly AccountAccountAccountTypeIdWithId[]
): AccountRefIndex {
  const index: AccountRefIndex = {}
  for (const row of rows) index[row.account_id] = toAccountRef(row)
  return index
}

export function isCurrencyAssetType(
  assetTypeId: number | null | undefined
): boolean {
  return assetTypeId === CURRENCY_ASSET_TYPE_ID
}

export function isCurrencyAsset(asset: AssetRef): boolean {
  return isCurrencyAssetType(asset.assetTypeId)
}

export function isPhysicalAssetType(
  assetTypeId: number | null | undefined
): boolean {
  return (
    assetTypeId === REAL_ESTATE_ASSET_TYPE_ID ||
    assetTypeId === VEHICLES_ASSET_TYPE_ID
  )
}

export function assetLabel(asset: AssetRef): string {
  return asset.ticker ?? asset.name ?? `Asset ${String(asset.assetId)}`
}

// A house or car is one unit under a generated ticker, so it reads by name.
export function readableAssetLabel(asset: AssetRef): string {
  if (isPhysicalAssetType(asset.assetTypeId) && asset.name) return asset.name
  return assetLabel(asset)
}

export interface AssetListing {
  readonly exchange: string | null
  readonly currency: string | null
}

// Listings of one fund share a name (VWRA and VWRP), so the exchange and currency tell
// them apart. They go first so a long name, not them, is what gets cut off.
export function listingDetail(
  name: string | null,
  listing: Partial<AssetListing>
): string | undefined {
  const parts = [listing.exchange, listing.currency, name].filter(
    (part): part is string => part !== null && part !== undefined && part !== ""
  )
  return parts.length === 0 ? undefined : parts.join(" · ")
}

export function assetDisplayName(asset: AssetRef): string {
  const label = assetLabel(asset)
  if (asset.name === null || asset.name === "" || asset.name === label)
    return label
  return asset.name
}

export function accountLabel(account: AccountRef): string {
  return account.name ?? "Unknown account"
}
