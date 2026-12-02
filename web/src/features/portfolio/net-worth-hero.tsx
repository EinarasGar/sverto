import { startTransition, useDeferredValue, type ReactNode } from "react"

import { useBaseCurrency, useUserId } from "@/auth"
import {
  HeroChart,
  HeroChartSkeleton,
  type ChartPeriod,
  type HeroChartSize,
} from "@/components/chart"
import { ErrorStateFor } from "@/components/layout/error-states"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { usePeriodSearch } from "@/components/layout/search-state"
import {
  historyChartPoints,
  useHoldingsSuspense,
  usePortfolioHistorySuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import { usePropertiesSuspense } from "@/features/properties/api"

// Null until the rows the saved ids name are known: a property hides with its loans.
export interface NetWorthFilter {
  excludeAccountIds: readonly string[] | null
  actions: ReactNode
  chips: ReactNode
}

function NetWorthChart({
  size,
  period,
  onPeriodChange,
  filter,
  excludeAccountIds,
}: {
  size: HeroChartSize
  period: ChartPeriod
  onPeriodChange: (next: ChartPeriod) => void
  filter: NetWorthFilter | undefined
  excludeAccountIds: readonly string[]
}) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const currency = useBaseCurrency()
  const series = usePortfolioHistorySuspense({
    userId,
    defaultAssetId,
    range: period,
    excludeAccountIds,
  })

  // The label names the ids this figure was fetched for, which trail the tables while
  // the new history loads. With every account left out there is nothing to plot: £0.
  const filtered = excludeAccountIds.length > 0
  return (
    <HeroChart
      data={historyChartPoints(series)}
      currency={currency}
      label={filtered ? "Filtered view" : "Net worth"}
      value={filtered && series.points.length === 0 ? 0 : undefined}
      actions={filter?.actions}
      summary={filter?.chips}
      size={size}
      period={period}
      onPeriodChange={onPeriodChange}
      emptyLabel="No history in this period"
    />
  )
}

export function AwaitFilterRows({ pending }: { pending: ReactNode }) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  useHoldingsSuspense({ userId, defaultAssetId })
  usePropertiesSuspense(userId)
  return pending
}

const NO_ACCOUNTS: readonly string[] = []

// The chart follows the filter a moment behind the tables: its history is fetched, and
// the old chart stays up until the new one arrives.
export function NetWorthHero({
  size = "default",
  filter,
}: {
  size?: HeroChartSize
  filter?: NetWorthFilter
}) {
  const [period, setPeriod] = usePeriodSearch()
  const excludeAccountIds = useDeferredValue(
    filter === undefined ? NO_ACCOUNTS : filter.excludeAccountIds
  )

  const changePeriod = (next: ChartPeriod) => {
    startTransition(() => {
      setPeriod(next)
    })
  }

  const frame = {
    actions: filter?.actions,
    controls: filter?.chips,
    period,
    onPeriodChange: changePeriod,
  }
  const skeleton = <HeroChartSkeleton label="Loading net worth" {...frame} />

  // A failed history keeps the filter controls up, so the filter that failed can be undone.
  return (
    <PanelBoundary
      pending={skeleton}
      error={(error, retry) => (
        <HeroChartSkeleton {...frame}>
          <ErrorStateFor error={error} onRetry={retry} />
        </HeroChartSkeleton>
      )}
      resetKey={`${period} ${excludeAccountIds?.join() ?? "pending"}`}
    >
      {excludeAccountIds === null ? (
        <AwaitFilterRows pending={skeleton} />
      ) : (
        <NetWorthChart
          size={size}
          period={period}
          onPeriodChange={changePeriod}
          filter={filter}
          excludeAccountIds={excludeAccountIds}
        />
      )}
    </PanelBoundary>
  )
}
