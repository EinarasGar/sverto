import type { CSSProperties } from "react"

import { DEMO_WORTH } from "../demo"
import { formatMoney, money } from "../money"
import { PlayIcon, Stop } from "../ui"

const HEADROOM = 0.1

function percent(share: number): string {
  return `${(share * 100).toFixed(2)}%`
}

function NetWorthFigure() {
  const { series, entries } = DEMO_WORTH
  const lastDay = series.length - 1
  const lowest = Math.min(...series)
  const highest = Math.max(...series)
  const low = lowest - (highest - lowest) * HEADROOM
  const high = highest + (highest - lowest) * HEADROOM

  const across = (day: number) => day / lastDay
  const down = (value: number) => (high - value) / (high - low)
  const line = series
    .map(
      (value, day) =>
        `${day === 0 ? "M" : "L"}${(across(day) * 100).toFixed(2)} ${(down(value) * 100).toFixed(2)}`
    )
    .join("")

  const opening = formatMoney(money(series[0] ?? 0))
  const closing = formatMoney(money(series.at(-1) ?? 0))
  const firstDate = entries[0]?.date ?? ""

  return (
    <figure
      className="worth"
      data-opened={DEMO_WORTH.opened}
      data-series={series.join(" ")}
      data-low={low}
      data-high={high}
    >
      <div className="worth__ledger">
        <p className="worth__title">
          What you record
          <span className="tt__note">A new ledger and its first entries</span>
        </p>
        <ol>
          {entries.map((entry) => (
            <li key={entry.at} className="worth__entry" data-day={entry.at}>
              <span className="worth__date">{entry.date}</span>
              <span className="worth__what">{entry.label}</span>
              <span className="worth__amount">{entry.amount}</span>
              {entry.note ? (
                <span className="worth__note">{entry.note}</span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <div className="worth__chart">
        <p className="worth__title">
          What Sverto works out
          <span className="tt__note">
            Net worth on <span data-date>{DEMO_WORTH.closes}</span>
          </span>
        </p>
        <button type="button" className="steps__play" aria-label="Play" hidden>
          <PlayIcon />
        </button>
        <p className="worth__figure" data-worth>
          {closing}
        </p>
        <div
          className="worth__plot"
          style={
            {
              "--at": 1,
              "--level": down(series.at(-1) ?? 0).toFixed(4),
            } as CSSProperties
          }
          role="img"
          aria-label={`Line chart of net worth from ${firstDate} to ${DEMO_WORTH.closes}. It starts at ${opening} and stays level through the transfer. After the purchase it rises and falls with the fund’s price, and it steps down at each expense, ending at ${closing}.`}
        >
          <svg
            className="worth__ink"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="worth-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" />
                <stop offset="1" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="worth__area" d={`${line}L100 100L0 100Z`} />
            <path className="worth__line" d={line} />
          </svg>
          {entries.map((entry) => (
            <span
              key={entry.at}
              className="worth__dot"
              data-day={entry.at}
              style={{
                left: percent(across(entry.at)),
                top: percent(down(series[entry.at] ?? 0)),
              }}
            />
          ))}
          <span className="worth__head" />
        </div>
        <p className="worth__ends">
          <span>{firstDate}</span>
          <span>{DEMO_WORTH.closes.slice(0, 6)}</span>
        </p>
      </div>
    </figure>
  )
}

export function DerivationSection() {
  return (
    <Stop
      id="how-it-works"
      title="Net worth tracking, worked out from your transactions and each day’s prices."
    >
      <div className="prose">
        <p>
          You record what happened and Sverto works out your net worth for every
          day. Income and spending move it. A transfer between your own accounts
          doesn’t, and a purchase costs only its fee: the cash becomes a holding
          that follows the market price. Correct an old entry and every day
          after it is corrected too.
        </p>
      </div>
      <NetWorthFigure />
    </Stop>
  )
}
