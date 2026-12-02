import {
  useMemo,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react"
import {
  Area,
  AreaChart,
  ReferenceDot,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import { Figure } from "@/components/figure"
import { useShellWidth } from "@/components/layout/breakpoints"
import { Stat, StatList } from "@/components/primitives/stat"
import {
  countOf,
  formatDateStamp,
  formatFigure,
  formatMoney,
  toDate,
  type DateInput,
} from "@/lib/format"

import {
  axisTicks,
  baseValueFor,
  chartDelta,
  hasPlottableSeries,
  indexAtRatio,
  pointStamp,
  ratioAtTime,
  resolvePoints,
  spanInDays,
  yDomainFor,
  type ChartPoint,
  type ChartShape,
} from "./chart-data"
import { heroChartHeight, type HeroChartSize } from "./heights"
import { PeriodSelector } from "./period-selector"
import { CHART_PERIODS, type ChartPeriod } from "./periods"

export interface ChartMarker {
  date: DateInput
  value: number
  label?: string
}

interface ChartReferenceLine {
  value: number
  label?: string
}

type HeroChartKind = "money" | "rate" | "plain" | "units"

interface HeroChartBaseProps {
  data: readonly ChartPoint[]
  label: ReactNode
  controls?: ReactNode
  actions?: ReactNode
  value?: number | null
  valueEmptyLabel?: string
  shape?: ChartShape
  size?: HeroChartSize
  period?: ChartPeriod
  periods?: readonly ChartPeriod[]
  onPeriodChange?: (period: ChartPeriod) => void
  summary?: ReactNode
  showChangeRatio?: boolean
  // Decimal places for the figures; each kind's own default when left out.
  decimals?: number
  markers?: readonly ChartMarker[]
  referenceLine?: ChartReferenceLine
  emptyLabel?: string
  locale?: string
}

type HeroChartCurrencyProps =
  | { kind?: "money"; currency: string }
  | { kind: Exclude<HeroChartKind, "money">; currency?: never }

export type HeroChartProps = HeroChartBaseProps & HeroChartCurrencyProps

const PLOT_MARGIN = { top: 2, right: 0, bottom: 0, left: 0 } as const

// How near the pointer must be, in pixels, to count as on a marker or on the dashed line.
const MARKER_HIT_RADIUS = 10
const LINE_HIT_DISTANCE = 6
// Within this distance of an edge the tooltip opens away from it.
const TOOLTIP_EDGE = 96
const TOOLTIP_HEADROOM = 56

interface ChartHover {
  x: number
  y: number
  align: "start" | "center" | "end"
  side: "top" | "bottom"
  title: string
  detail?: string
}

export function HeroChart({
  data,
  label,
  controls,
  actions,
  value,
  valueEmptyLabel,
  currency,
  kind = "money",
  shape = "asset",
  size = "default",
  period,
  periods = CHART_PERIODS,
  onPeriodChange,
  summary,
  showChangeRatio = true,
  decimals,
  markers,
  referenceLine,
  emptyLabel = "No history in this period",
  locale,
}: HeroChartProps) {
  const width = useShellWidth()
  const height = heroChartHeight(size, width)

  const points = useMemo(() => resolvePoints(data), [data])
  const plottable = hasPlottableSeries(points)
  const domain = useMemo(
    () =>
      yDomainFor(
        referenceLine === undefined
          ? points
          : [...points, { t: 0, value: referenceLine.value }],
        shape
      ),
    [points, shape, referenceLine]
  )
  const ticks = useMemo(() => axisTicks(points, 5, locale), [points, locale])

  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const scrubbing = activeIndex !== null && activeIndex < points.length
  const activePoint = scrubbing ? points[activeIndex] : undefined

  const delta = useMemo(
    () =>
      plottable
        ? chartDelta(points, scrubbing ? activeIndex : undefined)
        : null,
    [plottable, points, scrubbing, activeIndex]
  )

  const lastValue = useMemo(
    () =>
      [...points].reverse().find((point) => point.value !== null)?.value ??
      null,
    [points]
  )

  const markerSpots = useMemo(
    () =>
      (markers ?? []).flatMap((marker) => {
        const at = toDate(marker.date)
        const ratio = at === null ? null : ratioAtTime(points, at.getTime())
        if (marker.label === undefined || ratio === null) return []
        return [{ marker, index: indexAtRatio(points, ratio) }]
      }),
    [markers, points]
  )
  const activeMarkerLabels = scrubbing
    ? markerSpots
        .filter((spot) => spot.index === activeIndex)
        .map((spot) => spot.marker.label)
    : []

  const headlineValue = scrubbing
    ? (activePoint?.value ?? null)
    : value === undefined
      ? lastValue
      : value

  const [hover, setHover] = useState<ChartHover | null>(null)

  const figureText = (amount: number): string | null =>
    kind === "money"
      ? currency === undefined
        ? null
        : formatMoney(amount, { currency, locale })
      : formatFigure(amount, { kind, locale, decimals })

  // The scrubber covers the plot, so markers and the dashed line are found by position.
  const hoverAt = (
    px: number,
    py: number,
    plotWidth: number,
    plotHeight: number
  ): ChartHover | null => {
    const first = points[0]?.t
    const last = points.at(-1)?.t
    const [min, max] = domain
    if (first === undefined || last === undefined || max === min) return null

    const yOf = (amount: number) =>
      PLOT_MARGIN.top +
      ((max - amount) / (max - min)) * (plotHeight - PLOT_MARGIN.top)
    const placed = (x: number, y: number) => ({
      x,
      y,
      align:
        x < TOOLTIP_EDGE
          ? ("start" as const)
          : x > plotWidth - TOOLTIP_EDGE
            ? ("end" as const)
            : ("center" as const),
      side: y < TOOLTIP_HEADROOM ? ("bottom" as const) : ("top" as const),
    })

    let nearest: { distance: number; hover: ChartHover } | null = null
    for (const marker of markers ?? []) {
      const at = toDate(marker.date)?.getTime()
      if (at === undefined || at < first || at > last) continue
      const x = last === first ? 0 : ((at - first) / (last - first)) * plotWidth
      const y = yOf(marker.value)
      const distance = Math.hypot(px - x, py - y)
      if (distance > MARKER_HIT_RADIUS) continue
      if (nearest !== null && nearest.distance <= distance) continue
      const detail = marker.label ?? figureText(marker.value)
      nearest = {
        distance,
        hover: {
          ...placed(x, y),
          title: formatDateStamp(at, { locale, year: "always" }),
          ...(detail === null ? {} : { detail }),
        },
      }
    }
    if (nearest !== null) return nearest.hover

    if (referenceLine?.label === undefined) return null
    const lineY = yOf(referenceLine.value)
    return Math.abs(py - lineY) <= LINE_HIT_DISTANCE
      ? { ...placed(px, lineY), title: referenceLine.label }
      : null
  }

  const moveTo = (next: number) => {
    setActiveIndex(Math.min(points.length - 1, Math.max(0, next)))
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0) return
    const next = indexAtRatio(points, (event.clientX - rect.left) / rect.width)
    if (next !== null) setActiveIndex(next)
    setHover(
      hoverAt(
        event.clientX - rect.left,
        event.clientY - rect.top,
        rect.width,
        rect.height
      )
    )
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (points.length === 0) return
    const current = activeIndex ?? points.length - 1
    switch (event.key) {
      case "ArrowRight":
        moveTo(current + 1)
        break
      case "ArrowLeft":
        moveTo(current - 1)
        break
      case "Home":
        moveTo(0)
        break
      case "End":
        moveTo(points.length - 1)
        break
      case "Escape":
        setActiveIndex(null)
        break
      default:
        return
    }
    event.preventDefault()
  }

  const scrubStamp = scrubbing
    ? [pointStamp(points, activeIndex, locale), ...activeMarkerLabels].join(
        ", "
      )
    : undefined

  const scrubValueText = () => {
    if (!activePoint || scrubStamp === undefined) return undefined
    if (activePoint.value === null) return scrubStamp
    const figure = figureText(activePoint.value)
    return figure === null ? scrubStamp : `${scrubStamp}, ${figure}`
  }

  const showPeriods = period !== undefined && onPeriodChange !== undefined

  return (
    <section
      data-slot="hero-chart"
      data-state={plottable ? "ready" : "empty"}
      data-shape={shape}
      data-scrubbing={scrubbing ? "true" : "false"}
    >
      <div data-slot="hero-chart-header">
        <div data-slot="hero-chart-summary">
          {controls}
          <StatList>
            <Stat label={label}>
              <Figure
                value={headlineValue}
                kind={kind}
                currency={currency}
                decimals={decimals}
                locale={locale}
                {...(valueEmptyLabel === undefined
                  ? {}
                  : { emptyLabel: valueEmptyLabel })}
              />
            </Stat>
            <Stat
              label="Change"
              detail={
                scrubbing ? (
                  scrubStamp
                ) : delta === null ? undefined : (
                  <>
                    {showChangeRatio && delta.ratio !== null ? (
                      <>
                        <Figure
                          value={delta.ratio}
                          kind="percent"
                          scale="ratio"
                          sign="always"
                          locale={locale}
                        />{" "}
                      </>
                    ) : null}
                    {periodNote(spanInDays(points))}
                  </>
                )
              }
            >
              <Figure
                value={delta?.change ?? null}
                kind={kind}
                currency={currency}
                decimals={decimals}
                intent="gainLoss"
                locale={locale}
              />
            </Stat>
          </StatList>
          {summary}
        </div>
        <HeroChartActions actions={actions}>
          {showPeriods ? (
            <PeriodSelector
              value={period}
              periods={periods}
              onValueChange={onPeriodChange}
            />
          ) : null}
        </HeroChartActions>
      </div>

      {plottable ? (
        <div data-slot="hero-chart-plot" style={{ height }}>
          <AreaChart
            responsive
            data={points}
            margin={PLOT_MARGIN}
            style={{ height }}
          >
            <XAxis
              type="number"
              dataKey="t"
              domain={["dataMin", "dataMax"]}
              hide
            />
            <YAxis type="number" domain={domain} hide />
            <Area
              dataKey="value"
              type="monotone"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinejoin="round"
              fill="var(--muted)"
              baseValue={baseValueFor(domain, shape)}
              dot={false}
              activeDot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            {referenceLine === undefined ? null : (
              <ReferenceLine
                y={referenceLine.value}
                stroke="currentColor"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            )}
            {(markers ?? []).map((marker) => {
              const at = toDate(marker.date)
              if (!at) return null
              return (
                <ReferenceDot
                  key={`${at.getTime()}-${marker.value}`}
                  x={at.getTime()}
                  y={marker.value}
                  r={4.5}
                  fill="var(--background)"
                  stroke="currentColor"
                  strokeWidth={2}
                />
              )
            })}
            {activePoint === undefined ? null : (
              <ReferenceLine
                x={activePoint.t}
                stroke="var(--border)"
                strokeWidth={1}
              />
            )}
            {activePoint === undefined || activePoint.value === null ? null : (
              <ReferenceDot
                x={activePoint.t}
                y={activePoint.value}
                r={4}
                fill="var(--background)"
                stroke="currentColor"
                strokeWidth={2}
              />
            )}
          </AreaChart>
          <div
            data-slot="hero-chart-scrubber"
            role="slider"
            tabIndex={0}
            aria-label="Scrub the chart"
            aria-valuemin={0}
            aria-valuemax={Math.max(0, points.length - 1)}
            aria-valuenow={activeIndex ?? Math.max(0, points.length - 1)}
            aria-valuetext={scrubValueText()}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => {
              setActiveIndex(null)
              setHover(null)
            }}
            onKeyDown={handleKeyDown}
            onBlur={() => setActiveIndex(null)}
          />
          {hover === null ? null : (
            <div
              data-slot="chart-tooltip"
              data-align={hover.align}
              data-side={hover.side}
              style={{ left: hover.x, top: hover.y }}
              aria-hidden="true"
            >
              <span data-slot="chart-tooltip-title">{hover.title}</span>
              {hover.detail === undefined ? null : (
                <span data-slot="chart-tooltip-detail">{hover.detail}</span>
              )}
            </div>
          )}
        </div>
      ) : (
        <p data-slot="hero-chart-empty">{emptyLabel}</p>
      )}

      {plottable && ticks.length > 0 ? (
        <div data-slot="hero-chart-axis" aria-hidden="true">
          {ticks.map((tick, index) => (
            <span key={`${tick}-${index}`}>{tick}</span>
          ))}
        </div>
      ) : null}

      {/* Sighted users read the dashed line's name by pointing at it. */}
      {plottable && referenceLine?.label !== undefined ? (
        <p data-slot="visually-hidden">Dashed line: {referenceLine.label}</p>
      ) : null}
    </section>
  )
}

export function HeroChartActions({
  actions,
  children,
}: {
  actions: ReactNode
  children: ReactNode
}) {
  if (actions === undefined) return children
  return (
    <div data-slot="hero-chart-actions">
      {actions}
      {children}
    </div>
  )
}

function periodNote(days: number): string {
  if (days <= 0) return "today"
  return `over ${countOf(days, "day")}`
}
