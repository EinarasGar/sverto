import { format } from "date-fns"
import { describe, expect, it } from "vitest"

import { parseEditorDate } from "./date-input"

const NOW = new Date("2026-07-26T14:00:00Z")

function day(input: string): string | null {
  const { date } = parseEditorDate(input, NOW)
  return date === null ? null : format(new Date(date * 1000), "yyyy-MM-dd")
}

describe("the date field's parser", () => {
  it("reads the plain English the frame promises", () => {
    expect(day("today")).toBe("2026-07-26")
    expect(day("yesterday")).toBe("2026-07-25")
    expect(day("3 days ago")).toBe("2026-07-23")
  })

  it("reads a weekday as the most recent one, never today", () => {
    expect(day("sunday")).toBe("2026-07-19")
    expect(day("last friday")).toBe("2026-07-24")
  })

  it("reads written and numeric dates day first", () => {
    expect(day("2026-07-24")).toBe("2026-07-24")
    expect(day("05/06/2026")).toBe("2026-06-05")
    expect(day("24 Jul 2026")).toBe("2026-07-24")
  })

  it("refuses what it cannot read rather than keeping the old date", () => {
    expect(day("last-week-ish")).toBeNull()
    expect(day("31/02/2026")).toBeNull()
    expect(day("")).toBeNull()
  })

  it("resolves to the start of the day, in whole seconds", () => {
    const { date } = parseEditorDate("today", NOW)
    expect(Number.isInteger(date)).toBe(true)
    expect(format(new Date((date ?? 0) * 1000), "HH:mm")).toBe("00:00")
  })
})
