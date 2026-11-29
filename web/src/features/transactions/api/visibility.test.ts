import { describe, expect, it } from "vitest"

import {
  inverseIntent,
  planVisibility,
  visibilityTransition,
  writtenSubjects,
} from "./visibility"

describe("visibilityTransition", () => {
  it("moves a transaction in and out of the review queue and nowhere else", () => {
    expect(visibilityTransition("ghost", "markReviewed")).toEqual({
      kind: "write",
      to: "default",
    })
    expect(visibilityTransition("default", "markReviewed").kind).toBe(
      "unchanged"
    )
    expect(visibilityTransition("default", "markUnreviewed")).toEqual({
      kind: "write",
      to: "ghost",
    })
    expect(visibilityTransition("ghost", "markUnreviewed").kind).toBe(
      "unchanged"
    )
  })

  it("reads a transaction the server still calls hidden as a reviewed one", () => {
    expect(visibilityTransition("hidden", "markReviewed").kind).toBe(
      "unchanged"
    )
    expect(visibilityTransition("hidden", "markUnreviewed")).toEqual({
      kind: "write",
      to: "ghost",
    })
  })
})

describe("planVisibility", () => {
  it("writes only the rows that change, and undo restores exactly those", () => {
    const plan = planVisibility(
      [
        { transactionId: "tx-a", visibility: "ghost" },
        { transactionId: "tx-b", visibility: "ghost" },
        { transactionId: "tx-reviewed", visibility: "default" },
      ],
      "markReviewed"
    )
    expect(plan.writes).toEqual([
      { visibility: "default", transactionIds: ["tx-a", "tx-b"] },
    ])

    const undone = planVisibility(
      writtenSubjects(plan),
      inverseIntent(plan.intent)
    )
    expect(writtenSubjects(undone)).toEqual([
      { transactionId: "tx-a", visibility: "ghost" },
      { transactionId: "tx-b", visibility: "ghost" },
    ])
  })
})
