import type { CSSProperties } from "react"

import { DEMO_SALARY } from "../demo"
import type { Currency } from "../money"
import { PerReference } from "../statement"
import { Stop } from "../ui"

const ORDER: readonly Currency[] = ["GBP", "EUR", "USD"]

/** Width over height of the plot. The line's thickness is worked out from it, so the box must keep this ratio. */
const ASPECT = 9 / 4
const STROKE = 2
const REST = 0.8
const HEADROOM = 0.12

interface Point {
  readonly x: number
  readonly y: number
}

function changes(currency: Currency): number[] {
  const series = DEMO_SALARY.through[currency]
  const start = series[0]?.minor ?? 1
  return series.map((point) => point.minor / start - 1)
}

const PEAK = Math.max(...ORDER.flatMap(changes))

function shape(currency: Currency): Point[] {
  const moved = changes(currency)
  return DEMO_SALARY.through[currency].map((point, index) => ({
    x: (point.day - 1) / (DEMO_SALARY.daysInMonth - 1),
    y: REST - ((moved[index] ?? 0) / PEAK) * (REST - HEADROOM),
  }))
}

const SHAPES: Record<Currency, Point[]> = {
  EUR: shape("EUR"),
  GBP: shape("GBP"),
  USD: shape("USD"),
}

function percent(share: number): string {
  return `${(share * 100).toFixed(2)}%`
}

function nudged(share: number, pixels: number): string {
  return `calc(${percent(share)} + ${pixels.toFixed(2)}px)`
}

function areaUnder(points: readonly Point[]): string {
  const top = points.map((point) => `${percent(point.x)} ${percent(point.y)}`)
  return `polygon(0% 100%, ${top.join(", ")}, 100% 100%)`
}

function lineAlong(points: readonly Point[]): string {
  const normals = points.slice(1).map((point, index) => {
    const from = points[index] ?? point
    const run = (point.x - from.x) * ASPECT
    const rise = point.y - from.y
    const length = Math.hypot(run, rise)
    return { x: -rise / length, y: run / length }
  })
  const flat = { x: 0, y: 1 }
  const offsets = points.map((_, index) => {
    const before = normals[index - 1] ?? normals[index] ?? flat
    const after = normals[index] ?? before
    const sum = { x: before.x + after.x, y: before.y + after.y }
    const length = Math.hypot(sum.x, sum.y)
    const mitre = { x: sum.x / length, y: sum.y / length }
    const reach =
      STROKE / 2 / Math.max(mitre.x * after.x + mitre.y * after.y, 0.5)
    return { x: mitre.x * reach, y: mitre.y * reach }
  })
  const edge = (side: 1 | -1) =>
    points.map((point, index) => {
      const offset = offsets[index] ?? flat
      return `${nudged(point.x, side * offset.x)} ${nudged(point.y, side * offset.y)}`
    })
  return `polygon(${[...edge(-1), ...edge(1).reverse()].join(", ")})`
}

function perCurrency(build: (currency: Currency) => string): CSSProperties {
  return Object.fromEntries(
    ORDER.map((currency) => [`--${currency.toLowerCase()}`, build(currency)])
  )
}

function SalaryChart() {
  const salary = DEMO_SALARY
  const ends = [
    { date: "01 Jul", at: 0 },
    { date: "31 Jul", at: -1 },
  ]
  const span = (currency: Currency) =>
    `from ${salary.through[currency][0]?.value ?? ""} on 1 July to ${salary.through[currency].at(-1)?.value ?? ""} on 31 July`

  return (
    <figure className="fx">
      <figcaption>One {salary.amount} salary, through July</figcaption>
      <fieldset className="reference">
        <legend>Base currency</legend>
        {ORDER.map((currency) => (
          <label key={currency}>
            <input
              type="radio"
              name="salary-reference"
              value={currency}
              defaultChecked={currency === "GBP"}
            />
            <span>{currency}</span>
          </label>
        ))}
      </fieldset>
      <div
        className="fx__plot"
        role="img"
        aria-label={`Line chart of a ${salary.amount} salary on six days of July. In pounds the line is flat. In euros it runs ${span("EUR")}, and in dollars ${span("USD")}.`}
        style={{ aspectRatio: String(ASPECT) }}
      >
        <span
          className="fx__area"
          style={perCurrency((currency) => areaUnder(SHAPES[currency]))}
        />
        <span className="fx__rest" style={{ top: percent(REST) }} />
        <span
          className="fx__line"
          style={perCurrency((currency) => lineAlong(SHAPES[currency]))}
        />
        {SHAPES.GBP.map((point, index) => (
          <span
            key={point.x}
            className="fx__dot"
            style={{
              left: percent(point.x),
              ...perCurrency((currency) =>
                percent(SHAPES[currency][index]?.y ?? REST)
              ),
            }}
          />
        ))}
      </div>
      <div className="fx__ends">
        {ends.map((end) => (
          <p key={end.date}>
            {end.date}
            <PerReference
              render={(reference) => {
                const value = salary.through[reference].at(end.at)?.value
                return reference === "GBP" ? (
                  <b>{value}</b>
                ) : (
                  <mark>{value}</mark>
                )
              }}
            />
          </p>
        ))}
      </div>
    </figure>
  )
}

export function CurrencySection() {
  return (
    <Stop
      id="multi-currency"
      title="Multi-currency net worth tracking: earn in pounds, spend in euros, invest in dollars."
    >
      <div className="prose">
        <p>
          Any account can hold pounds, euros and dollars side by side, and more
          than 140 currencies are built in. Each amount stays in the currency
          you were paid or charged in, so it matches your bank statement. Totals
          are shown in your base currency, with each past day at that day’s
          rate, so last year’s net worth doesn’t move when the pound does.
        </p>
      </div>
      <SalaryChart />
    </Stop>
  )
}
