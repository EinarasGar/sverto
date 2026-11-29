import type { PropertyKind } from "@/api"
import type {
  AssetHolding,
  AssetPosition,
  FoldedHoldings,
  PortfolioOverviewView,
} from "@/features/portfolio/api"
import { accountTypeTaxonomy } from "@/lib/domain/accounts"
import type { AccountRef, AssetRef } from "@/lib/domain/refs"
import {
  accountLabel,
  assetDisplayName,
  isCurrencyAsset,
  isPhysicalAssetType,
  readableAssetLabel,
} from "@/lib/domain/refs"

export interface HoldingAccountRow {
  key: string
  accountId: string
  account: AccountRef | null
  label: string
  units: number | null
  value: number | null
  position: AssetPosition | null
}

interface PropertyRowPart {
  propertyId: string
  kind: PropertyKind
  assetValue: number
  loanBalance: number
}

export interface PortfolioHoldingRow {
  key: string
  assetId: number
  asset: AssetRef | null
  label: string
  subLabel: string | null
  isCash: boolean
  units: number | null
  // Null as soon as one holding in the row has no rate: a partial sum would read as the whole.
  value: number | null
  ratelessCount: number
  accounts: HoldingAccountRow[]
  lifetime: AssetHolding | null
  property: PropertyRowPart | null
}

export interface LiabilityRow {
  key: string
  accountId: string
  label: string
  typeLabel: string
  value: number
}

function subLabelOf(asset: AssetRef | null): string | null {
  if (asset === null) return null
  const name = assetDisplayName(asset)
  return name === readableAssetLabel(asset) ? null : name
}

function byValueDesc(
  a: { value: number | null },
  b: { value: number | null }
): number {
  if (a.value === null) return b.value === null ? 0 : 1
  if (b.value === null) return -1
  return b.value - a.value
}

// Holdings carry cash and rateless rows the overview drops, so rows come from holdings
// and the overview's lifetime figures are attached where it has them.
export function buildHoldingRows(
  folded: FoldedHoldings,
  overview: PortfolioOverviewView
): PortfolioHoldingRow[] {
  const assetRows = folded.assets.map((entry): PortfolioHoldingRow => {
    const asset = entry.asset
    const physical = isPhysicalAssetType(asset?.assetTypeId)
    const positionsByAccount = new Map(
      (overview.assetsById[entry.assetId]?.positions ?? []).map((position) => [
        position.accountId,
        position,
      ])
    )

    const accounts: HoldingAccountRow[] = entry.holdings
      .map((holding) => ({
        key: `${String(entry.assetId)}:${holding.accountId}`,
        accountId: holding.accountId,
        account: holding.account,
        label:
          holding.account === null
            ? "Unknown account"
            : accountLabel(holding.account),
        units: physical ? null : holding.units,
        value: holding.value,
        position: positionsByAccount.get(holding.accountId) ?? null,
      }))
      .sort(byValueDesc)

    return {
      key: String(entry.assetId),
      assetId: entry.assetId,
      asset,
      label:
        asset === null
          ? `Asset ${String(entry.assetId)}`
          : readableAssetLabel(asset),
      subLabel: subLabelOf(asset),
      isCash: asset !== null && isCurrencyAsset(asset),
      units: physical ? null : entry.units,
      value: entry.ratelessCount > 0 ? null : entry.value,
      ratelessCount: entry.ratelessCount,
      accounts,
      lifetime: overview.assetsById[entry.assetId] ?? null,
      property: null,
    }
  })

  const propertyRows = folded.properties.map((entry): PortfolioHoldingRow => ({
    key: `property:${entry.property.propertyId}`,
    assetId: entry.property.assetId,
    asset: entry.asset,
    label: entry.property.name,
    subLabel: null,
    isCash: false,
    units: null,
    value: entry.ratelessCount > 0 ? null : entry.value,
    ratelessCount: entry.ratelessCount,
    accounts: [],
    lifetime: null,
    property: {
      propertyId: entry.property.propertyId,
      kind: entry.property.kind,
      assetValue: entry.assetValue,
      loanBalance: entry.loanBalance,
    },
  }))

  return [...assetRows, ...propertyRows].sort(byValueDesc)
}

function buildLiabilityRows(folded: FoldedHoldings): LiabilityRow[] {
  return folded.liabilities.map((entry) => {
    const typeId = entry.account?.accountTypeId ?? null
    return {
      key: entry.accountId,
      accountId: entry.accountId,
      label:
        entry.account === null
          ? "Unknown account"
          : accountLabel(entry.account),
      typeLabel:
        accountTypeTaxonomy(typeId === null ? null : { id: typeId })?.name ??
        "Liability",
      value: entry.value,
    }
  })
}

export function hasLifetimeGain(row: PortfolioHoldingRow): boolean {
  return !row.isCash && row.property === null && row.lifetime !== null
}

// Money prints in pence, and a total must foot to the rows printed above it. Rounded by
// Intl, as Figure rounds; toFixed rounds 1678.195 the other way.
const PENCE = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})

export function printedMoney(value: number): number {
  return Number(PENCE.format(value))
}

export interface HoldingsSummary {
  rows: PortfolioHoldingRow[]
  liabilities: LiabilityRow[]
  holdingsTotal: number
  liabilitiesTotal: number
  totalGains: number | null
}

export function summariseHoldings(
  folded: FoldedHoldings,
  overview: PortfolioOverviewView
): HoldingsSummary {
  const rows = buildHoldingRows(folded, overview)
  const liabilities = buildLiabilityRows(folded)
  const gainRows = rows.filter(hasLifetimeGain)
  const sum = (values: readonly number[]) =>
    values.reduce((total, value) => total + printedMoney(value), 0)

  return {
    rows,
    liabilities,
    holdingsTotal: sum(rows.map((row) => row.value ?? 0)),
    liabilitiesTotal: sum(liabilities.map((row) => row.value)),
    totalGains:
      gainRows.length === 0
        ? null
        : sum(gainRows.map((row) => row.lifetime?.totalGains ?? 0)),
  }
}
