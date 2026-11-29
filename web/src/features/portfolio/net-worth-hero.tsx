import { startTransition } from "react"

import { useBaseCurrency, useUserId } from "@/auth"
import {
  HeroChart,
  HeroChartSkeleton,
  type ChartPeriod,
  type HeroChartSize,
} from "@/components/chart"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { usePeriodSearch } from "@/components/layout/search-state"
import {
  historyChartPoints,
  usePortfolioHistorySuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"

function NetWorthChart({
  size,
  period,
  onPeriodChange,
}: {
  size: HeroChartSize
  period: ChartPeriod
  onPeriodChange: (next: ChartPeriod) => void
}) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const currency = useBaseCurrency()
  const series = usePortfolioHistorySuspense({
    userId,
    defaultAssetId,
    range: period,
  })

  return (
    <HeroChart
      data={historyChartPoints(series)}
      currency={currency}
      label="Net worth"
      size={size}
      period={period}
      onPeriodChange={onPeriodChange}
      emptyLabel="No history in this period"
    />
  )
}

export function NetWorthHero({ size = "default" }: { size?: HeroChartSize }) {
  const [period, setPeriod] = usePeriodSearch()

  const changePeriod = (next: ChartPeriod) => {
    startTransition(() => {
      setPeriod(next)
    })
  }

  return (
    <PanelBoundary
      pending={
        <HeroChartSkeleton
          label="Loading net worth"
          period={period}
          onPeriodChange={changePeriod}
        />
      }
    >
      <NetWorthChart
        size={size}
        period={period}
        onPeriodChange={changePeriod}
      />
    </PanelBoundary>
  )
}
