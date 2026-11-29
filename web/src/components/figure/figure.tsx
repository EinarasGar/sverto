import {
  EM_DASH,
  formatFigure,
  toFigureNumber,
  type FigureFormatOptions,
  type FigureKind,
  type FigureValue,
  type PercentScale,
  type SignDisplay,
} from "@/lib/format"

import type { OwnProps } from "../own-props"

import { useFigureBaseCurrency } from "./base-currency"

export type FigureIntent =
  "neutral" | "spending" | "inflow" | "gainLoss" | "ghost"

const ALWAYS_SIGNED: ReadonlySet<FigureIntent> = new Set([
  "spending",
  "inflow",
  "gainLoss",
])

// Money that came in is coloured; money that went out is not, or a ledger of everyday
// spending would be a column of red.
const INFLOW_COLOURED: ReadonlySet<FigureIntent> = new Set([
  "spending",
  "inflow",
])

export type FigureProps = OwnProps<"span", "children" | "color"> & {
  value: FigureValue
  kind?: FigureKind
  intent?: FigureIntent
  sign?: SignDisplay
  currency?: string
  ticker?: string | null
  scale?: PercentScale
  decimals?: number
  locale?: string
  compact?: boolean
  emptyLabel?: string
  text?: string
}

type FigureViewProps = Omit<FigureProps, "currency" | "kind"> & {
  currency: string
  kind: FigureKind
}

interface FigureFormatInput {
  currency: string
  ticker: string | null | undefined
  scale: PercentScale | undefined
  decimals: number | undefined
  locale: string | undefined
  compact: boolean | undefined
}

function figureFormat(
  kind: FigureKind,
  input: FigureFormatInput
): FigureFormatOptions {
  const { locale, decimals, compact } = input
  switch (kind) {
    case "units":
      return { kind, ticker: input.ticker, locale, decimals, compact }
    case "percent":
      return { kind, scale: input.scale, locale, decimals }
    case "rate":
      return { kind, locale, decimals }
    case "plain":
      return { kind, locale, decimals, compact }
    case "money":
      return { kind, currency: input.currency, locale, decimals, compact }
  }
}

export function Figure({ kind = "money", currency, ...props }: FigureProps) {
  const needsBaseCurrency =
    kind === "money" &&
    currency === undefined &&
    toFigureNumber(props.value) !== null
  if (needsBaseCurrency) {
    return <BaseCurrencyFigure kind={kind} {...props} />
  }
  return <FigureView kind={kind} currency={currency ?? ""} {...props} />
}

function BaseCurrencyFigure(props: Omit<FigureViewProps, "currency">) {
  const baseCurrency = useFigureBaseCurrency()
  return <FigureView currency={baseCurrency ?? ""} {...props} />
}

function FigureView({
  value,
  kind,
  intent = "neutral",
  sign,
  currency,
  ticker,
  scale,
  decimals,
  locale,
  compact,
  emptyLabel = "Not applicable",
  text,
  ...props
}: FigureViewProps) {
  if (toFigureNumber(value) === null) {
    return (
      <span aria-label={emptyLabel} {...props} data-slot="figure">
        {EM_DASH}
      </span>
    )
  }

  const format = figureFormat(kind, {
    currency,
    ticker,
    scale,
    decimals,
    locale,
    compact,
  })
  const resolvedSign: SignDisplay = ALWAYS_SIGNED.has(intent)
    ? "always"
    : (sign ?? "auto")

  const printed = text ?? formatFigure(value, { ...format, sign: resolvedSign })

  return (
    <span {...props} data-slot="figure" data-trend={trendFor(intent, printed)}>
      {printed}
    </span>
  )
}

function trendFor(
  intent: FigureIntent,
  printed: string
): "gain" | "loss" | undefined {
  if (intent === "gainLoss") return trendOf(printed)
  if (!INFLOW_COLOURED.has(intent)) return undefined
  return trendOf(printed) === "gain" ? "gain" : undefined
}

// Read from the printed sign, so an amount that rounds to zero takes no colour.
function trendOf(printed: string): "gain" | "loss" | undefined {
  if (printed.includes("+")) return "gain"
  return /[\u2212-]/.test(printed) ? "loss" : undefined
}
