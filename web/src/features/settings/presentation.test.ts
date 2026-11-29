import { describe, expect, it } from "vitest"

import {
  connectionStatusLabel,
  consentLabel,
  lastSyncLabel,
  resetLabel,
} from "./presentation"

const NOW = Date.UTC(2026, 6, 31, 12, 0, 0)
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe("resetLabel", () => {
  it("refuses to guess when the server sent no stamp", () => {
    expect(resetLabel(null, NOW)).toBe("reset time unknown")
  })

  it("counts down in minutes inside the hour", () => {
    expect(resetLabel(NOW + 24 * MINUTE, NOW)).toBe("resets in 24 minutes")
    expect(resetLabel(NOW + MINUTE, NOW)).toBe("resets in 1 minute")
  })

  it("never rounds a live window down to zero minutes", () => {
    expect(resetLabel(NOW + 1_000, NOW)).toBe("resets in 1 minute")
  })

  it("switches to hours, then to a date", () => {
    expect(resetLabel(NOW + 3 * HOUR, NOW)).toBe("resets in 3 hours")
    expect(resetLabel(NOW + 2 * DAY, NOW)).toContain("resets ")
    expect(resetLabel(NOW + 2 * DAY, NOW)).not.toContain("in ")
  })

  it("says so when the window is already over", () => {
    expect(resetLabel(NOW - MINUTE, NOW)).toBe("resetting now")
  })
})

describe("lastSyncLabel", () => {
  it("says a binding that has never run was never synced", () => {
    expect(lastSyncLabel(null, NOW)).toBe("Never synced")
  })

  it("reads back the last run", () => {
    expect(lastSyncLabel(NOW - 14 * MINUTE, NOW)).toBe("Synced 14 minutes ago")
    expect(lastSyncLabel(NOW - 2 * HOUR, NOW)).toBe("Synced 2 hours ago")
  })
})

describe("consentLabel", () => {
  it("warns inside the fortnight and states the date", () => {
    const label = consentLabel(NOW + 3 * DAY, NOW)
    expect(label).toContain("expires")
    expect(label).toContain("3 days left")
  })

  it("says expired in the past tense", () => {
    expect(consentLabel(NOW - DAY, NOW)).toContain("expired")
  })

  it("stays quiet when the consent is far off", () => {
    expect(consentLabel(NOW + 120 * DAY, NOW)).not.toContain("left")
  })
})

describe("connectionStatusLabel", () => {
  it("never reads a failing or unrecognised connection as quiet", () => {
    expect(connectionStatusLabel("error")).toBe("Needs attention")
    expect(connectionStatusLabel("unknown")).toBe("Needs attention")
    expect(connectionStatusLabel("revoked")).toBe("Revoked")
  })
})
