import { describe, expect, it } from "vitest"

import {
  DEMO_STATEMENT,
  DEMO_SALARY,
  DEMO_POSITION,
  DEMO_PROPOSAL,
  DEMO_RECEIPT,
  DEMO_WORTH,
} from "./demo"

function cents(text: string): number {
  const negative = text.includes("−")
  const value = Math.round(Number(text.replace(/[^0-9.]/g, "")) * 100)
  return negative ? -value : value
}

describe("the example month", () => {
  it("prints a net worth that is the sum of its parts in every currency", () => {
    for (const reference of ["EUR", "GBP", "USD"] as const) {
      const { total, parts } = DEMO_STATEMENT.netWorth[reference]
      const sum = parts.reduce(
        (acc, part) => acc + (part.negative ? -1 : 1) * cents(part.amount),
        0
      )
      expect(sum).toBe(cents(total))
    }
  })

  it("leaves an entry untouched when the reference is its own currency", () => {
    const salary = DEMO_STATEMENT.rows[0]
    expect(salary?.value.GBP).toBe(salary?.recorded)
  })

  it("values the same salary on each date from its own amount", () => {
    const euros = DEMO_SALARY.through.EUR
    expect(euros[0]?.value).toBe(DEMO_STATEMENT.rows[0]?.value.EUR.slice(1))
    expect(euros.at(-1)?.value).not.toBe(euros[0]?.value)
    expect(
      DEMO_SALARY.through.GBP.every(
        (point) => point.value === DEMO_SALARY.amount
      )
    ).toBe(true)
  })

  it("splits the receipt into entries that add up to its total", () => {
    const lines = DEMO_RECEIPT.lines.reduce(
      (acc, line) => acc + cents(line.price),
      0
    )
    const entries = DEMO_PROPOSAL.entries.reduce(
      (acc, entry) => acc + cents(entry.amount),
      0
    )
    expect(lines).toBe(cents(DEMO_RECEIPT.total))
    expect(entries).toBe(cents(DEMO_PROPOSAL.amount))
    expect(-entries).toBe(lines)
  })

  it("closes the oldest lot first and totals only the open ones", () => {
    const { lots, total, days } = DEMO_POSITION
    days.forEach((_, step) => {
      const open = lots.filter((lot) => lot.held[step] && !lot.closed[step])
      const value = open.reduce(
        (acc, lot) => acc + (lot.value.from[step] ?? 0),
        0
      )
      const gain = open.reduce(
        (acc, lot) => acc + (lot.gain.from[step] ?? 0),
        0
      )
      const basis = open.reduce((acc, lot) => acc + cents(lot.basis), 0)
      expect(value).toBe(total.value.from[step])
      expect(gain).toBe(total.gain.from[step])
      expect(basis).toBe(cents(total.basis[step] ?? ""))
      expect(value - basis).toBe(gain)
    })

    const [oldest, ...rest] = lots
    expect(oldest?.closed.at(-1)).toBe(true)
    expect(rest.every((lot) => !lot.closed.at(-1))).toBe(true)
  })

  it("lets a sale change the total outright, and nothing else", () => {
    const { lots, total } = DEMO_POSITION
    const sale = lots[0]?.closed.indexOf(true) ?? -1
    expect(total.value.toward[sale - 1]).not.toBe(total.value.from[sale])
    expect(lots[1]?.value.toward[sale - 1]).toBe(lots[1]?.value.from[sale])
  })

  it("moves net worth by a purchase's fee and not at all by a transfer", () => {
    const { series, entries } = DEMO_WORTH
    const [paidIn, transfer, purchase] = entries
    expect(series[paidIn?.at ?? -1]).toBe(cents(paidIn?.amount ?? ""))
    expect(series[transfer?.at ?? -1]).toBe(series[(transfer?.at ?? 0) - 1])
    expect(
      (series[purchase?.at ?? -1] ?? 0) - (series[(purchase?.at ?? 0) - 1] ?? 0)
    ).toBe(-100)
  })
})
