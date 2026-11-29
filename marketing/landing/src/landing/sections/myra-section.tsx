import type { CSSProperties, ReactNode } from "react"

import { DEMO_PORTFOLIO, DEMO_PROPOSAL, DEMO_RECEIPT, DEMO_TOLD } from "../demo"
import { Arrow, Mark, PlayIcon, Stop } from "../ui"

const ASKED = 300
const THINKING = 1200
const WORKING = 1400
const WORD = 45
/** How much longer a scene stays when it ends on a card to read. */
const CARD = 1800
const REST = 3600

type Part = string | { figure: string }

function startsAt(from: number, until?: number): CSSProperties {
  return {
    "--at": `${String(from)}ms`,
    ...(until === undefined ? {} : { "--until": `${String(until)}ms` }),
  } as CSSProperties
}

/** An answer that arrives a word at a time, and the moment its last word is in. */
function streamed(parts: readonly Part[], from: number) {
  let words = 0
  const nodes = parts.map((part) => {
    const text = typeof part === "string" ? part : part.figure
    const pieces = text.split(/(\s+)/).map((piece) => {
      if (piece.trim() === "") return piece
      words += 1
      return (
        <span
          key={words}
          className="chat__word"
          style={startsAt(from + (words - 1) * WORD)}
        >
          {piece}
        </span>
      )
    })
    return typeof part === "string" ? (
      pieces
    ) : (
      <mark key={part.figure}>{pieces}</mark>
    )
  })
  return { nodes, end: from + words * WORD }
}

function Chevron() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  )
}

/** A piece of the conversation that takes its place in the log at a given moment. */
function Fold({
  from,
  until,
  close = false,
  children,
}: {
  from: number
  until?: number
  close?: boolean
  children: ReactNode
}) {
  return (
    <div
      className="chat__fold"
      data-close={close || undefined}
      style={startsAt(from, until)}
    >
      <div>{children}</div>
    </div>
  )
}

/** A line that is busy from one moment to the next, then stays as a record of what was done. */
function Status({
  from,
  until,
  busy,
  done,
}: {
  from: number
  until: number
  busy: string
  done: string
}) {
  return (
    <Fold from={from} until={until} close>
      <p className="chat__status">
        <span className="chat__busy">
          <i className="chat__spinner" />
          {busy}
        </span>
        <span className="chat__done">
          <Chevron />
          {done}
        </span>
      </p>
    </Fold>
  )
}

/** Myra's side of a turn: it thinks, runs one tool, then answers. */
function reply(
  from: number,
  tool: string,
  answer: readonly Part[],
  after?: (from: number) => ReactNode
) {
  const ran = from + THINKING + WORKING
  const text = streamed(answer, ran + 200)
  return {
    length: text.end + (after ? CARD : 0) + REST,
    body: (
      <>
        <Status
          from={from}
          until={from + THINKING}
          busy="Thinking…"
          done="Thought process"
        />
        <Status
          from={from + THINKING}
          until={ran}
          busy={`Running ${tool}…`}
          done={`Ran ${tool}`}
        />
        <Fold from={ran + 200}>
          <p className="chat__answer">
            <span className="sr-only">Myra: </span>
            {text.nodes}
          </p>
        </Fold>
        {after?.(text.end + 150)}
      </>
    ),
  }
}

function Receipt() {
  const receipt = DEMO_RECEIPT
  return (
    <div className="slip">
      <p className="slip__shop">
        {DEMO_PROPOSAL.merchant}
        <span className="tt__note">Till receipt</span>
      </p>
      <ul>
        {receipt.lines.map((line) => (
          <li key={line.item}>
            <span>{line.item}</span>
            <span>{line.price}</span>
          </li>
        ))}
      </ul>
      <p className="slip__total">
        <span>Total, {receipt.currency}</span>
        <span>{receipt.total}</span>
      </p>
      <p className="slip__stamp">{receipt.stamp}</p>
    </div>
  )
}

function Proposal({
  proposal,
}: {
  proposal: typeof DEMO_PROPOSAL | typeof DEMO_TOLD
}) {
  return (
    <div className="ticket">
      <p className="ticket__state">Waiting for you</p>
      <div className="ticket__head">
        <p className="ticket__title">
          {proposal.merchant}
          <span className="tt__note">{proposal.meta}</span>
        </p>
        <p className="ticket__amount">{proposal.amount}</p>
      </div>
      <ul className="ticket__entries">
        {proposal.entries.map((entry) => (
          <li key={entry.label}>
            <span>{entry.label}</span>
            <span>{entry.amount}</span>
          </li>
        ))}
      </ul>
      <div className="ticket__actions" aria-hidden="true">
        <span className="button">Approve</span>
        <span className="button" data-tone="outline">
          Deny
        </span>
      </div>
    </div>
  )
}

function scenes() {
  const portfolio = DEMO_PORTFOLIO
  const asked = reply(ASKED + 800, "get portfolio overview", [
    "They’re worth ",
    { figure: portfolio.value },
    ", up ",
    { figure: `${portfolio.gain} (${portfolio.gainRatio})` },
    ` on what you paid. The biggest gain is ${portfolio.best.ticker}, at `,
    { figure: `${portfolio.best.gain} (${portfolio.best.gainRatio})` },
    ".",
  ])
  const told = reply(
    ASKED + 1400,
    "2 tool calls",
    ["Here’s the draft."],
    (from) => (
      <Fold from={from}>
        <Proposal proposal={DEMO_TOLD} />
      </Fold>
    )
  )

  return [
    {
      label: "Ask a question",
      length: asked.length,
      you: "How are my investments doing?",
      myra: asked.body,
    },
    {
      label: "Add a transaction",
      length: told.length,
      you: DEMO_TOLD.said,
      myra: told.body,
    },
  ]
}

function Chat() {
  const turns = scenes()

  return (
    <figure
      className="chat"
      data-lengths={turns.map((turn) => turn.length).join(" ")}
    >
      <fieldset className="steps">
        <legend className="sr-only">Show Myra when you</legend>
        {turns.map((turn, index) => (
          <label key={turn.label}>
            <input
              type="radio"
              name="myra-scene"
              value={index + 1}
              defaultChecked={index === 0}
            />
            <span className="steps__what">{turn.label}</span>
          </label>
        ))}
        <button type="button" className="steps__play" aria-label="Play" hidden>
          <PlayIcon />
        </button>
      </fieldset>

      <div className="chat__window">
        <p className="chat__head">
          <Mark />
          Myra
        </p>
        <div className="chat__scenes">
          {turns.map((turn, index) => (
            <div
              key={turn.label}
              className="chat__scene"
              data-scene={index + 1}
            >
              <div className="chat__log">
                <Fold from={ASKED}>
                  <p className="chat__you">
                    <span className="sr-only">You: </span>
                    {turn.you}
                  </p>
                </Fold>
                {turn.myra}
              </div>
            </div>
          ))}
        </div>
        <p className="chat__composer" aria-hidden="true">
          Ask about your money…
          <span className="chat__send">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </span>
        </p>
      </div>
    </figure>
  )
}

export function MyraSection() {
  return (
    <Stop
      id="myra"
      title="Myra, the AI assistant, drafts transactions and waits for your approval."
    >
      <figure className="figure draft">
        <div className="draft__flow">
          <Receipt />
          <Arrow />
          <Proposal proposal={DEMO_PROPOSAL} />
        </div>
      </figure>

      <div className="prose">
        <p>
          You can also ask in plain words (“How much did I spend on trains in
          Q2?”) and search by meaning: “morning coffee” finds payments that only
          carry a café’s name.
        </p>
        <p>AI features are off until you turn them on.</p>
      </div>

      <Chat />
    </Stop>
  )
}
