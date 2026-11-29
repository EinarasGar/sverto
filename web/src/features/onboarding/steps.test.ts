import { describe, expect, it } from "vitest"

import { ONBOARDING_STEPS, resumeStep, stepsAfterVersion } from "./steps"

describe("stepsAfterVersion", () => {
  it("walks a brand-new account through every step", () => {
    expect(stepsAfterVersion(0)).toEqual(ONBOARDING_STEPS)
  })

  it("shows an account that finished version 1 only what version 2 added", () => {
    expect(stepsAfterVersion(1)).toEqual(["ai"])
  })

  it("has nothing left for an account on the current version", () => {
    expect(stepsAfterVersion(2)).toEqual([])
  })
})

describe("resumeStep", () => {
  it("picks up after the base currency for an account that already has one", () => {
    expect(resumeStep(ONBOARDING_STEPS)).toBe("ai")
    expect(resumeStep(["ai"])).toBe("ai")
  })
})
