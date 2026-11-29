import type { ReactNode } from "react"

import { useBaseCurrency } from "@/auth"
import { HeroChart } from "@/components/chart"

import type { PropertyTrend } from "./property-trend"

export function PropertyValueChart({
  trend,
  value,
  noRate,
  summary,
}: {
  trend: PropertyTrend
  value: number | null
  noRate: boolean
  summary: ReactNode
}) {
  const baseCurrency = useBaseCurrency()
  const noRateLabel = `No exchange rate to ${baseCurrency}`
  return (
    <HeroChart
      data={trend.line}
      markers={trend.markers}
      currency={baseCurrency}
      label="Value"
      value={value}
      summary={summary}
      size="tall"
      emptyLabel={noRate ? noRateLabel : "No valuations yet"}
      {...(noRate ? { valueEmptyLabel: noRateLabel } : {})}
    />
  )
}
