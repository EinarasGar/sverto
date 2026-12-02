import type { ReactNode } from "react"

import { LoadingState } from "@/components/states"

import { HeroChartActions } from "./hero-chart"
import { PeriodSelector } from "./period-selector"
import type { ChartPeriod } from "./periods"

export interface HeroChartSkeletonProps {
  label?: string
  controls?: ReactNode
  actions?: ReactNode
  period?: ChartPeriod
  periods?: readonly ChartPeriod[]
  onPeriodChange?: (period: ChartPeriod) => void
  children?: ReactNode
}

export function HeroChartSkeleton({
  label = "Loading chart",
  controls,
  actions,
  period,
  periods,
  onPeriodChange,
  children,
}: HeroChartSkeletonProps) {
  return (
    <section data-slot="hero-chart" data-state="pending">
      <div data-slot="hero-chart-header">
        <div data-slot="hero-chart-summary">{controls}</div>
        <HeroChartActions actions={actions}>
          {period === undefined || onPeriodChange === undefined ? null : (
            <PeriodSelector
              value={period}
              onValueChange={onPeriodChange}
              {...(periods === undefined ? {} : { periods })}
            />
          )}
        </HeroChartActions>
      </div>
      {children ?? <LoadingState label={label} />}
    </section>
  )
}
