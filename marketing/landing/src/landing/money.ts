export type Currency = "EUR" | "GBP" | "USD"

export const REFERENCE_CURRENCIES = ["EUR", "GBP", "USD"] as const

export interface Money {
  readonly minor: number
  readonly currency: Currency
}

const SYMBOL: Record<Currency, string> = { EUR: "€", GBP: "£", USD: "$" }

const TWO_DECIMALS = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function money(minor: number, currency: Currency = "EUR"): Money {
  return { minor, currency }
}

export function formatMoney(
  value: Money,
  sign: "auto" | "always" = "auto"
): string {
  const magnitude =
    SYMBOL[value.currency] + TWO_DECIMALS.format(Math.abs(value.minor) / 100)
  if (value.minor < 0) return `−${magnitude}`
  return sign === "always" && value.minor > 0 ? `+${magnitude}` : magnitude
}

export function formatPercent(ratio: number): string {
  const percent = (Math.abs(ratio) * 100).toFixed(1)
  return `${ratio < 0 ? "−" : "+"}${percent}%`
}

/** `perBase` is the number of quote units one base unit buys, times 10,000. */
export function formatRate(
  base: Currency,
  quote: Currency,
  perBase: number
): string {
  return `${SYMBOL[base]}1\u00a0=\u00a0${SYMBOL[quote]}${(perBase / 10_000).toFixed(4)}`
}

export function roundHalfAway(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value))
}

export type FigureKind = "money" | "gain" | "percent"

/** A figure the lots table plays through: an amount in minor units, a signed one, or a ratio. */
export function formatFigure(kind: FigureKind, value: number): string {
  if (kind === "percent") return formatPercent(value)
  return formatMoney(
    money(Math.round(value)),
    kind === "gain" ? "always" : "auto"
  )
}
