import type {
  AssetPairMetadata,
  AssetRate,
  AssetType,
  GetAssetResponse,
  GetAssetsLineResponse,
} from "@/api"
import type { AssetListing, AssetRef } from "@/lib/domain/refs"
import { toAssetPairRef, toAssetRef } from "@/lib/domain/refs"
import type { AssetId } from "@/lib/query"

export interface AssetTypeRef {
  readonly id: number
  readonly name: string
}

export interface AssetDetail {
  readonly assetId: AssetId
  readonly ticker: string
  readonly exchange: string | null
  readonly name: string
  readonly assetType: AssetTypeRef
  readonly baseAsset: AssetRef | null
  readonly pairs: readonly AssetRef[]
}

export interface AssetQuote {
  readonly rate: number
  readonly asOf: Date
}

export interface RatePoint {
  readonly date: Date
  readonly rate: number
}

export function toAssetTypeRef(raw: AssetType): AssetTypeRef {
  return { id: raw.id, name: raw.name }
}

export function toAssetDetail(
  assetId: AssetId,
  raw: GetAssetResponse
): AssetDetail {
  return {
    assetId,
    ticker: raw.ticker,
    exchange: raw.exchange ?? null,
    name: raw.name,
    assetType: toAssetTypeRef(raw.asset_type),
    baseAsset: raw.base_asset ? toAssetPairRef(raw.base_asset) : null,
    pairs: raw.pairs.map(toAssetPairRef),
  }
}

export type AssetSearchHit = AssetRef & AssetListing

export function toAssetSearchHit(row: GetAssetsLineResponse): AssetSearchHit {
  return {
    ...toAssetRef(row),
    exchange: row.exchange ?? null,
    currency: row.currency ?? null,
  }
}

export function fromUnixSeconds(seconds: number): Date {
  return new Date(seconds * 1000)
}

// The server flattens an `Option<AssetPairMetadata>`, so a pair with no rate path arrives
// as `{}` although the generated type marks both fields required. That is no quote, never 0.
export function toAssetQuote(
  raw: Partial<AssetPairMetadata> | null | undefined
): AssetQuote | null {
  if (
    raw === null ||
    raw === undefined ||
    typeof raw.latest_rate !== "number" ||
    typeof raw.last_updated !== "number"
  ) {
    return null
  }
  return { rate: raw.latest_rate, asOf: fromUnixSeconds(raw.last_updated) }
}

export function toRatePoints(raw: readonly AssetRate[]): RatePoint[] {
  return raw.map((point) => ({
    date: fromUnixSeconds(point.date),
    rate: point.rate,
  }))
}
