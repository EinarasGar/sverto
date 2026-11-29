import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"

import {
  CHART_PERIOD_LABELS,
  CHART_PERIODS,
  isChartPeriod,
  type ChartPeriod,
} from "./periods"

export interface PeriodSelectorProps {
  value: ChartPeriod
  onValueChange: (period: ChartPeriod) => void
  periods?: readonly ChartPeriod[]
}

export function PeriodSelector({
  value,
  onValueChange,
  periods = CHART_PERIODS,
}: PeriodSelectorProps) {
  return (
    <SegmentedControl
      aria-label="Period"
      value={value}
      onValueChange={(next) => {
        if (isChartPeriod(next) && next !== value) onValueChange(next)
      }}
    >
      <SegmentedControlIndicator />
      {periods.map((option) => (
        <SegmentedControlItem key={option} value={option}>
          {CHART_PERIOD_LABELS[option]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
