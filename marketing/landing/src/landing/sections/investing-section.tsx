import type { ReactNode } from "react"

import { DEMO_POSITION } from "../demo"
import { formatFigure, type FigureKind } from "../money"
import { PlayIcon, Stop } from "../ui"

type Lot = (typeof DEMO_POSITION.lots)[number]

interface Track {
  readonly from: readonly number[]
  readonly toward: readonly number[]
}

/** The numbers of the steps a flag holds on, as the stylesheet matches them: `2 3 4`. */
function stepsWhere(flags: readonly boolean[], wanted = true): string {
  return flags
    .flatMap((flag, index) => (flag === wanted ? [index + 1] : []))
    .join(" ")
}

/** A figure the page script plays along the timeline. It is printed at its final value. */
function Live({ kind, track }: { kind: FigureKind; track: Track }) {
  return (
    <span
      data-live={kind}
      data-from={track.from.join(" ")}
      data-toward={track.toward.join(" ")}
    >
      {formatFigure(kind, track.from.at(-1) ?? 0)}
    </span>
  )
}

/** Alternatives that share one cell, each shown on its own steps. */
function Roll({
  parts,
}: {
  parts: readonly { steps: string; content: ReactNode }[]
}) {
  const shown = parts.filter((part) => part.steps !== "")
  const [only] = shown
  if (only && shown.length === 1) return only.content

  return (
    <span className="roll">
      {shown.map((part) => (
        <span
          key={part.steps}
          data-step={part.steps}
          data-until={part.steps.at(-1)}
        >
          {part.content}
        </span>
      ))}
    </span>
  )
}

/** One text per step. Steps in a row with the same text share an element, so only a change shows. */
function Stepped({ texts }: { texts: readonly string[] }) {
  const parts: { steps: string; content: string }[] = []
  texts.forEach((text, index) => {
    const last = parts.at(-1)
    if (last?.content === text) last.steps += ` ${String(index + 1)}`
    else parts.push({ steps: String(index + 1), content: text })
  })
  return <Roll parts={parts} />
}

function Tag({
  steps,
  brief = false,
  children,
}: {
  steps: string
  brief?: boolean
  children: string
}) {
  return steps ? (
    <span className="tag" data-step={steps} data-brief={brief || undefined}>
      {children}
    </span>
  ) : null
}

function LotRow({ lot }: { lot: Lot }) {
  const closed = stepsWhere(lot.closed)
  const open = stepsWhere(lot.closed, false)

  return (
    <tr role="row" data-closed={closed || undefined}>
      <th scope="row" role="rowheader">
        {lot.name}
        <Tag steps={stepsWhere(lot.isNew)} brief>
          New
        </Tag>
        <Tag steps={closed}>Closed</Tag>
        <span className="tt__note">{lot.opened}</span>
      </th>
      <td role="cell" data-numeric data-label="Units">
        {lot.units}
      </td>
      <td role="cell" data-numeric data-label="Price paid">
        {lot.pricePaid}
      </td>
      <td role="cell" data-numeric data-label="Cost basis">
        {lot.basis}
      </td>
      <td role="cell" data-numeric data-label="Value">
        <Roll
          parts={[
            { steps: open, content: <Live kind="money" track={lot.value} /> },
            {
              steps: closed,
              content: (
                <>
                  sold at {lot.sale?.price}
                  <span className="tt__note">{lot.sale?.date}</span>
                </>
              ),
            },
          ]}
        />
      </td>
      <td role="cell" data-numeric data-gain data-label="Gain">
        <Roll
          parts={[
            {
              steps: open,
              content: (
                <>
                  <Live kind="gain" track={lot.gain} />
                  <span className="tt__note">
                    <Live kind="percent" track={lot.gainRatio} />
                  </span>
                </>
              ),
            },
            {
              steps: closed,
              content: (
                <>
                  {lot.sale?.realised}
                  <span className="tt__note">realised</span>
                </>
              ),
            },
          ]}
        />
      </td>
    </tr>
  )
}

export function InvestingSection() {
  const position = DEMO_POSITION
  const { steps, lots, total } = position
  const always = lots.filter((lot) => lot.held.every(Boolean))
  const later = lots.filter((lot) => !lot.held.every(Boolean))

  return (
    <Stop
      id="investing"
      title="Portfolio tracking by purchase lot, with FIFO cost basis."
    >
      <div className="prose">
        <p>
          Sverto tracks stocks, ETFs, funds, bonds and crypto by purchase lot,
          first in, first out (FIFO). Dealing fees go into the cost basis, and
          realised and unrealised gains are shown separately.
        </p>
      </div>

      <figure
        className="figure lots"
        data-now={steps.length}
        data-days={position.days.join(" ")}
      >
        <fieldset className="steps" hidden>
          <legend className="sr-only">Show the position on</legend>
          {steps.map((step, index) => (
            <label key={step.date}>
              <input
                type="radio"
                name="position-step"
                value={index + 1}
                defaultChecked={index === steps.length - 1}
              />
              <span className="steps__what">{step.event}</span>
              <span className="steps__when">
                {step.date.slice(0, -4)}
                <span>{step.date.slice(-4)}</span>
              </span>
            </label>
          ))}
          <button type="button" className="steps__play" aria-label="Play">
            <PlayIcon />
          </button>
        </fieldset>

        <table className="tt tt--lots" role="table">
          <caption>
            {position.ticker}
            <span className="tt__note">
              {position.name} · {position.account}
            </span>
            <span className="tt__note">
              Unit price <Live kind="money" track={position.unitPrice} /> on{" "}
              <span data-live="date">{steps.at(-1)?.date}</span>
            </span>
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                Lot
              </th>
              <th scope="col" role="columnheader" data-numeric>
                Units
              </th>
              <th scope="col" role="columnheader" data-numeric>
                Price paid
              </th>
              <th scope="col" role="columnheader" data-numeric>
                Cost basis
              </th>
              <th scope="col" role="columnheader" data-numeric>
                Value
              </th>
              <th scope="col" role="columnheader" data-numeric>
                Gain
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {always.map((lot) => (
              <LotRow key={lot.name} lot={lot} />
            ))}
          </tbody>
          {later.map((lot) => (
            <tbody
              key={lot.name}
              role="rowgroup"
              className="fold"
              data-step={stepsWhere(lot.held)}
            >
              <LotRow lot={lot} />
            </tbody>
          ))}
          <tbody role="rowgroup" className="lots__total">
            <tr role="row" data-total>
              <th scope="row" role="rowheader">
                Still held
                <span className="tt__note">
                  <Stepped texts={total.openLots} />
                </span>
              </th>
              <td role="cell" data-numeric data-label="Units">
                <Stepped texts={total.units} />
              </td>
              <td role="cell" />
              <td role="cell" data-numeric data-label="Cost basis">
                <Stepped texts={total.basis} />
              </td>
              <td role="cell" data-numeric data-label="Value">
                <Live kind="money" track={total.value} />
              </td>
              <td role="cell" data-numeric data-gain data-label="Gain">
                <mark>
                  <Live kind="gain" track={total.gain} />
                </mark>
                <span className="tt__note">
                  <Live kind="percent" track={total.gainRatio} />
                </span>
              </td>
            </tr>
          </tbody>
          {later.map((lot) => (
            <tbody
              key={lot.name}
              className="fold fold--spare"
              data-step={stepsWhere(lot.held, false)}
              aria-hidden="true"
            >
              <LotRow lot={lot} />
            </tbody>
          ))}
        </table>
      </figure>
    </Stop>
  )
}
