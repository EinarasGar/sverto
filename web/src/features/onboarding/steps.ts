import { createContext } from "react"

export const ONBOARDING_STEPS = ["welcome", "currency", "ai", "start"] as const

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

const INTRODUCED_IN_VERSION: Record<OnboardingStep, number> = {
  welcome: 1,
  currency: 1,
  ai: 2,
  start: 1,
}

export function stepsAfterVersion(
  completedVersion: number
): readonly OnboardingStep[] {
  return ONBOARDING_STEPS.filter(
    (step) => INTRODUCED_IN_VERSION[step] > completedVersion
  )
}

export function resumeStep(steps: readonly OnboardingStep[]): OnboardingStep {
  return (
    steps.find((step) => step !== "welcome" && step !== "currency") ?? "start"
  )
}

// True once the user has left the first step, so each new step takes focus from the
// step that just unmounted; the first step leaves focus where the page load put it.
export const StepMovedContext = createContext(false)
