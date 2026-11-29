import type { ReactNode } from "react"

import { LoadingState } from "@/components/states"

import { PeriodSelector } from "./period-selector"
import type { ChartPeriod } from "./periods"

export interface HeroChartSkeletonProps {
  label?: string
  controls?: ReactNode
  period?: ChartPeriod
  periods?: readonly ChartPeriod[]
  onPeriodChange?: (period: ChartPeriod) => void
}

export function HeroChartSkeleton({
  label = "Loading chart",
  controls,
  period,
  periods,
  onPeriodChange,
}: HeroChartSkeletonProps) {
  return (
    <section data-slot="hero-chart" data-state="pending">
      <div data-slot="hero-chart-header">
        <div data-slot="hero-chart-summary">{controls}</div>
        {period === undefined || onPeriodChange === undefined ? null : (
          <PeriodSelector
            value={period}
            onValueChange={onPeriodChange}
            {...(periods === undefined ? {} : { periods })}
          />
        )}
      </div>
      <LoadingState label={label} />
    </section>
  )
}
