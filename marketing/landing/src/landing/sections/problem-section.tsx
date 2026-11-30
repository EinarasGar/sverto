import type { CSSProperties, ReactNode } from "react"

import { Wrap } from "../ui"

const HUB = { x: 170, y: 170 }

function FileIcon({ kind }: { kind: string }) {
  return (
    <>
      <path d="M-11-15h13l9 9v21h-22z" />
      <path d="M2-15v9h9" />
      <text className="flow__kind" y="9">
        {kind}
      </text>
    </>
  )
}

/** `angle` is in degrees clockwise from the top; `reach` is the distance from the hub. */
interface Source {
  readonly label: string
  readonly angle: number
  readonly reach: number
  readonly tilt: number
  readonly icon: ReactNode
}

const SOURCES: readonly Source[] = [
  {
    label: "Banks",
    angle: 3,
    reach: 122,
    tilt: -6,
    icon: (
      <>
        <path d="M-11-3.5 0-11l11 7.5z" />
        <path d="M-7 0v7M0 0v7M7 0v7M-11 10.5h22" />
      </>
    ),
  },
  {
    label: "Brokers",
    angle: 42,
    reach: 116,
    tilt: 5,
    icon: (
      <>
        <path d="M-10 7l6-6.5 4.5 3.5L9-6" />
        <path d="M4-6.5h5.5V-1" />
      </>
    ),
  },
  {
    label: "PDF statement",
    angle: 80,
    reach: 124,
    tilt: 6,
    icon: <FileIcon kind="PDF" />,
  },
  {
    label: "CSV statement",
    angle: 117,
    reach: 126,
    tilt: -5,
    icon: <FileIcon kind="CSV" />,
  },
  {
    label: "Receipt photo",
    angle: 167,
    reach: 124,
    tilt: 5,
    icon: (
      <>
        <path d="M-9-15H9v30l-3-2.2-3 2.2-3-2.2-3 2.2-3-2.2-3 2.2z" />
        <path d="M-4.5-8h9M-4.5-3h9M-4.5 2h5" />
      </>
    ),
  },
  {
    label: "Manual input",
    angle: 211,
    reach: 118,
    tilt: -6,
    icon: (
      <>
        <path d="M-10 10l1.4-5L5.6-9a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L-5 8.6z" />
        <path d="M3.4-6.8l3.4 3.4" />
      </>
    ),
  },
  {
    label: "API",
    angle: 250,
    reach: 122,
    tilt: 5,
    icon: <path d="M-4-7l-7 7 7 7M4-7l7 7-7 7" />,
  },
  {
    label: "MCP",
    angle: 289,
    reach: 120,
    tilt: -5,
    icon: (
      <>
        <path d="M-4-11v5M4-11v5M0 6v5" />
        <path d="M-8-6H8v4a8 8 0 0 1-16 0z" />
      </>
    ),
  },
  {
    label: "AI chat",
    angle: 328,
    reach: 118,
    tilt: -4,
    icon: (
      <>
        <path d="M-8.5-10h17a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-9l-5 5v-5h-3a2.5 2.5 0 0 1-2.5-2.5v-10a2.5 2.5 0 0 1 2.5-2.5z" />
        <path d="M0-6.5l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3z" />
      </>
    ),
  },
]

function place(source: Source, index: number) {
  const radians = ((source.angle - 90) * Math.PI) / 180
  const x = Math.round(HUB.x + source.reach * Math.cos(radians))
  const y = Math.round(HUB.y + source.reach * Math.sin(radians))
  const bow = index % 2 === 0 ? 14 : -14
  const midX = Math.round((x + HUB.x) / 2 - bow * Math.sin(radians))
  const midY = Math.round((y + HUB.y) / 2 + bow * Math.cos(radians))
  return {
    x,
    y,
    labelY: y < HUB.y - 40 ? y - 37 : y + 37,
    path: `M${String(x)} ${String(y)}Q${String(midX)} ${String(midY)} ${String(HUB.x)} ${String(HUB.y)}`,
  }
}

function Inflows() {
  const placed = SOURCES.map((source, index) => ({
    ...source,
    ...place(source, index),
  }))

  return (
    <figure className="flow">
      <svg
        viewBox="0 0 340 340"
        role="img"
        aria-label={`${SOURCES.map((source) => source.label).join(", ")}: all of it goes into Sverto.`}
      >
        {placed.map((source, index) => (
          <g key={source.label} style={{ "--row": index } as CSSProperties}>
            <path className="flow__line" d={source.path} />
            <path className="flow__dots" d={source.path} />
          </g>
        ))}
        {placed.map((source) => (
          <g key={source.label}>
            <g
              className="flow__tile"
              transform={`translate(${String(source.x)} ${String(source.y)}) rotate(${String(source.tilt)})`}
            >
              <rect x="-23" y="-23" width="46" height="46" rx="11" />
              {source.icon}
            </g>
            <text x={source.x} y={source.labelY}>
              {source.label}
            </text>
          </g>
        ))}
        <g
          className="flow__hub"
          transform={`translate(${String(HUB.x)} ${String(HUB.y)})`}
        >
          <rect x="-30" y="-30" width="60" height="60" rx="15" />
          <g transform="scale(0.105) translate(-256 -256)">
            <circle cx="256" cy="256" r="146" />
            <line x1="104" y1="334" x2="408" y2="178" />
            <circle className="flow__dot" cx="256" cy="256" r="28" />
          </g>
        </g>
      </svg>
    </figure>
  )
}

export function ProblemSection() {
  return (
    <section id="problem" className="sheet">
      <Wrap className="doc">
        <div className="intro">
          <h2>
            Spending and investments in one app, instead of two apps and a
            spreadsheet.
          </h2>
          <p className="lede">
            A budgeting app leaves out your portfolio and a portfolio tracker
            has no expense tracking, so you keep both and reconcile them in a
            spreadsheet. Sverto holds both, and you don’t type it all in:
            connect your bank or broker, import a statement or photograph a
            receipt.
          </p>
        </div>
        <Inflows />
      </Wrap>
    </section>
  )
}
