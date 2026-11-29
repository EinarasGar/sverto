import type { ChartMarker, ChartPoint } from "@/components/chart"
import type { RatePoint } from "@/features/assets/api"
import { formatDateStamp, formatMoney } from "@/lib/format"

import { valueTrend } from "./value-trend"

export interface PropertyTrend {
  line: ChartPoint[]
  markers: ChartMarker[]
}

export function propertyTrend(
  valuations: readonly RatePoint[],
  currentValue: number | null,
  baseCurrency: string,
  now: number
): PropertyTrend {
  const line = valueTrend(
    valuations.map((point) => ({
      timestamp: point.date.getTime() / 1000,
      value: point.rate,
    })),
    Math.floor(now / 1000),
    currentValue
  ).map((point) => ({ date: point.timestamp * 1000, value: point.value }))

  return {
    line,
    markers: valuations
      .filter((point) => point.date.getTime() <= now)
      .map((point) => ({
        date: point.date,
        value: point.rate,
        label: `${formatMoney(point.rate, { currency: baseCurrency })} · ${formatDateStamp(point.date, { year: "always" })}`,
      })),
  }
}
