import { Link, useNavigate } from "@tanstack/react-router"

import { Figure } from "@/components/figure"
import { DataTable, Section, Stack } from "@/components/primitives"
import type {
  AccountHoldings as AccountHoldingsEntry,
  PortfolioOverviewView,
} from "@/features/portfolio/api"
import type { AssetRef } from "@/lib/domain/refs"
import {
  isCurrencyAssetType,
  isPhysicalAssetType,
  readableAssetLabel,
} from "@/lib/domain/refs"

interface HoldingLine {
  assetId: number
  asset: AssetRef | null
  units: number
  value: number | null
  gains: number | null
  returnRatio: number | null
}

type HoldingRow =
  | { kind: "asset"; line: HoldingLine }
  | { kind: "total"; value: number | null; gains: number | null }

function holdingName(line: HoldingLine): string {
  return line.asset === null
    ? `Asset ${String(line.assetId)}`
    : readableAssetLabel(line.asset)
}

function opensAssetPage(line: HoldingLine): boolean {
  return !isPhysicalAssetType(line.asset?.assetTypeId)
}

function holdingSubLabel(line: HoldingLine): string | null {
  const asset = line.asset
  if (
    asset === null ||
    asset.ticker === null ||
    isPhysicalAssetType(asset.assetTypeId)
  ) {
    return null
  }
  return asset.name
}

// The overview leaves out assets with no rate to the base currency, so those rows come
// from the holdings call with nothing but their units.
function holdingLines(
  overview: PortfolioOverviewView,
  whole: AccountHoldingsEntry | undefined
): HoldingLine[] {
  const rateless = new Set(
    (whole?.holdings ?? [])
      .filter((holding) => holding.value === null)
      .map((holding) => holding.assetId)
  )
  const priced = overview.assets
    .filter((holding) => !isCurrencyAssetType(holding.asset?.assetTypeId))
    .map((holding): HoldingLine => {
      const valued = !rateless.has(holding.assetId)
      return {
        assetId: holding.assetId,
        asset: holding.asset,
        units: holding.unitsRemaining,
        value: valued ? holding.marketValue : null,
        gains: valued ? holding.totalGains : null,
        returnRatio: valued ? holding.returnRatio : null,
      }
    })
  const unpriced = (whole?.holdings ?? [])
    .filter(
      (holding) =>
        holding.value === null &&
        !isCurrencyAssetType(holding.asset?.assetTypeId) &&
        overview.assetsById[holding.assetId] === undefined
    )
    .map((holding): HoldingLine => ({
      assetId: holding.assetId,
      asset: holding.asset,
      units: holding.units,
      value: null,
      gains: null,
      returnRatio: null,
    }))
  return [...priced, ...unpriced]
}

export function AccountHoldings({
  accountId,
  overview,
  whole,
}: {
  accountId: string
  overview: PortfolioOverviewView
  whole: AccountHoldingsEntry | undefined
}) {
  const navigate = useNavigate()
  const lines = holdingLines(overview, whole)
  if (lines.length === 0) return null

  const valued = lines.filter((line) => line.value !== null)
  const total = valued.reduce((sum, line) => sum + (line.value ?? 0), 0)
  const gains = valued.reduce((sum, line) => sum + (line.gains ?? 0), 0)
  const assetRows = lines.map((line): HoldingRow => ({ kind: "asset", line }))
  const rows: HoldingRow[] =
    lines.length > 1
      ? [
          ...assetRows,
          {
            kind: "total",
            value: valued.length === 0 ? null : total,
            gains: valued.length === 0 ? null : gains,
          },
        ]
      : assetRows

  return (
    <Section title="Holdings">
      <DataTable<HoldingRow>
        caption="Holdings"
        rows={rows}
        rowKey={(row) =>
          row.kind === "total" ? "total" : String(row.line.assetId)
        }
        isSummary={(row) => row.kind === "total"}
        rowOpen={(row) =>
          row.kind === "total" || !opensAssetPage(row.line)
            ? undefined
            : () => {
                void navigate({
                  to: "/portfolio/$assetId",
                  params: { assetId: String(row.line.assetId) },
                  search: { account: accountId },
                })
              }
        }
        columns={[
          {
            id: "asset",
            header: "Asset",
            rowHeader: true,
            cell: (row) => {
              if (row.kind === "total") return "Total"
              const sub = holdingSubLabel(row.line)
              return (
                <Stack gap={0}>
                  {opensAssetPage(row.line) ? (
                    <Link
                      to="/portfolio/$assetId"
                      params={{ assetId: String(row.line.assetId) }}
                      search={{ account: accountId }}
                    >
                      {holdingName(row.line)}
                    </Link>
                  ) : (
                    <span>{holdingName(row.line)}</span>
                  )}
                  {sub === null ? null : (
                    <span data-slot="cell-note">{sub}</span>
                  )}
                </Stack>
              )
            },
          },
          {
            id: "units",
            header: "Units",
            numeric: true,
            showFrom: "stacked",
            cell: (row) =>
              row.kind === "total" ? null : (
                <Figure
                  value={
                    isPhysicalAssetType(row.line.asset?.assetTypeId)
                      ? null
                      : row.line.units
                  }
                  kind="units"
                />
              ),
          },
          {
            id: "value",
            header: "Value",
            numeric: true,
            cell: (row) => (
              <Figure
                value={row.kind === "total" ? row.value : row.line.value}
                emptyLabel="No exchange rate"
              />
            ),
          },
          {
            id: "share",
            header: "% of account",
            numeric: true,
            showFrom: "tight",
            cell: (row) =>
              row.kind === "total" ? null : (
                <Figure
                  value={
                    row.line.value === null || total === 0
                      ? null
                      : row.line.value / total
                  }
                  kind="percent"
                  scale="ratio"
                />
              ),
          },
          {
            id: "gains",
            header: "Total gain",
            numeric: true,
            showFrom: "stacked",
            cell: (row) => (
              <Figure
                value={row.kind === "total" ? row.gains : row.line.gains}
                intent="gainLoss"
              />
            ),
          },
          {
            id: "return",
            header: "Return",
            numeric: true,
            showFrom: "tight",
            cell: (row) =>
              row.kind === "total" ? null : (
                <Figure
                  value={row.line.returnRatio}
                  kind="percent"
                  scale="ratio"
                  intent="gainLoss"
                />
              ),
          },
        ]}
      />
    </Section>
  )
}
