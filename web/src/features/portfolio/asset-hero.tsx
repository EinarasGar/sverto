import { startTransition, useMemo, type ReactNode } from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"

import { useUserId } from "@/auth"
import {
  HeroChart,
  HeroChartSkeleton,
  type ChartMarker,
  type ChartPeriod,
  type ChartPoint,
} from "@/components/chart"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { useSearchState } from "@/components/layout/search-state"
import { assetConvertedRatesQueryOptions } from "@/features/assets/api"
import type { AssetHolding, HistorySeries } from "@/features/portfolio/api"
import {
  historyChartPoints,
  useAccountPortfolioHistorySuspense,
  usePortfolioHistorySuspense,
} from "@/features/portfolio/api"
import type { AssetRef } from "@/lib/domain/refs"
import { assetLabel } from "@/lib/domain/refs"
import { formatFigure, formatMoney } from "@/lib/format"

import {
  ASSET_CHART_SERIES,
  readAssetChartSeries,
  writeAssetChartSeries,
  type AssetChartSeries,
} from "./asset-series"

const SERIES_LABELS: Record<AssetChartSeries, string> = {
  price: "Price",
  value: "Value",
  units: "Units",
}

const SERIES_LOADING: Record<AssetChartSeries, string> = {
  price: "Loading price",
  value: "Loading value",
  units: "Loading units",
}

interface ChartProps {
  assetId: number
  // The currency the page is shown in: the user's base currency unless they pick another.
  currency: AssetRef
  period: ChartPeriod
  onPeriodChange: (next: ChartPeriod) => void
  controls: ReactNode
}

function AssetPriceChart({
  assetId,
  currency,
  holding,
  period,
  onPeriodChange,
  controls,
}: ChartProps & { holding: AssetHolding }) {
  const ticker = assetLabel(currency)
  const { data: rates } = useSuspenseQuery(
    assetConvertedRatesQueryOptions(assetId, currency.assetId, period)
  )

  const points = useMemo<ChartPoint[]>(
    () => rates.map((point) => ({ date: point.date, value: point.rate })),
    [rates]
  )
  const markers = useMemo<ChartMarker[]>(
    () =>
      holding.lots.map((lot) => ({
        date: lot.addedAt,
        value: lot.addPrice,
        label: `Bought ${formatFigure(lot.unitsAdded, { kind: "units" })} at ${formatMoney(lot.addPrice, { currency: ticker })}`,
      })),
    [holding.lots, ticker]
  )
  const average = holding.averageUnitCost

  return (
    <HeroChart
      data={points}
      currency={ticker}
      label={SERIES_LABELS.price}
      controls={controls}
      size="tall"
      period={period}
      onPeriodChange={onPeriodChange}
      markers={markers}
      emptyLabel="No history in this period"
      {...(average === null
        ? {}
        : {
            referenceLine: {
              value: average,
              label: `Average cost ${formatMoney(average, { currency: ticker })}`,
            },
          })}
    />
  )
}

type HoldingChartProps = ChartProps & {
  series: Exclude<AssetChartSeries, "price">
}

function historyScope({
  assetId,
  currency,
  series,
  period,
}: HoldingChartProps) {
  return {
    assetId,
    defaultAssetId: series === "units" ? assetId : currency.assetId,
    range: period,
  }
}

function PortfolioHoldingChart(props: HoldingChartProps) {
  const history = usePortfolioHistorySuspense({
    userId: useUserId(),
    ...historyScope(props),
  })
  return <HoldingChart {...props} history={history} />
}

function AccountHoldingChart({
  accountId,
  ...props
}: HoldingChartProps & { accountId: string }) {
  const history = useAccountPortfolioHistorySuspense({
    userId: useUserId(),
    accountId,
    ...historyScope(props),
  })
  return <HoldingChart {...props} history={history} />
}

function HoldingChart({
  currency,
  series,
  period,
  onPeriodChange,
  controls,
  history,
}: HoldingChartProps & { history: HistorySeries }) {
  const shared = {
    data: historyChartPoints(history),
    label: SERIES_LABELS[series],
    controls,
    size: "tall",
    period,
    onPeriodChange,
    emptyLabel: "No history in this period",
    showChangeRatio: false,
  } as const

  return series === "units" ? (
    <HeroChart {...shared} kind="units" />
  ) : (
    <HeroChart {...shared} currency={assetLabel(currency)} />
  )
}

export function AssetHero({
  assetId,
  accountId,
  currency,
  holding,
  period,
  onPeriodChange,
}: {
  assetId: number
  accountId: string | undefined
  currency: AssetRef
  holding: AssetHolding
  period: ChartPeriod
  onPeriodChange: (next: ChartPeriod) => void
}) {
  const [series, setSeries] = useSearchState(
    "chart",
    readAssetChartSeries,
    writeAssetChartSeries
  )
  const controls = (
    <SegmentedControl
      aria-label="Chart"
      value={series}
      onValueChange={(next) => {
        const chosen = readAssetChartSeries(next ?? undefined)
        startTransition(() => {
          setSeries(chosen)
        })
      }}
    >
      <SegmentedControlIndicator />
      {ASSET_CHART_SERIES.map((option) => (
        <SegmentedControlItem key={option} value={option}>
          {SERIES_LABELS[option]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
  const chart = { assetId, currency, period, onPeriodChange, controls }

  return (
    <PanelBoundary
      pending={
        <HeroChartSkeleton
          label={SERIES_LOADING[series]}
          controls={controls}
          period={period}
          onPeriodChange={onPeriodChange}
        />
      }
    >
      {series === "price" ? (
        <AssetPriceChart {...chart} holding={holding} />
      ) : accountId === undefined ? (
        <PortfolioHoldingChart {...chart} series={series} />
      ) : (
        <AccountHoldingChart {...chart} series={series} accountId={accountId} />
      )}
    </PanelBoundary>
  )
}
