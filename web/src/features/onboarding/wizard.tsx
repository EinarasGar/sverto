import { Suspense, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { UsersApiFactory } from "@/api"
import { authMeQueryKey, useAuth, useAuthMe, useUserId } from "@/auth"
import { api } from "@/lib/api"
import type { AssetRef } from "@/lib/domain/refs"
import { CURRENT_ONBOARDING_VERSION } from "@/components/layout/onboarding"
import { LoadingState } from "@/components/states"
import { useSetAiFeatures } from "@/features/ai-features"
import { AuthShell } from "@/features/auth-screens"

import { AiFeaturesStep } from "./ai-features-step"
import { BaseCurrencyStep } from "./base-currency-step"
import type { StartPath } from "./start-paths"
import { StartStep } from "./start-step"
import {
  resumeStep,
  StepMovedContext,
  stepsAfterVersion,
  type OnboardingStep,
} from "./steps"
import { WelcomeStep } from "./welcome-step"

type Destination = () => Promise<void>

export function OnboardingWizard() {
  const userId = useUserId()
  const { baseCurrency } = useAuth()
  const me = useAuthMe(true)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [steps] = useState(() =>
    stepsAfterVersion(
      baseCurrency === null ? 0 : (me.data?.onboarding_version ?? 0)
    )
  )
  const [position, setPosition] = useState<{
    step: OnboardingStep
    moved: boolean
  }>(() => ({
    step: baseCurrency === null ? "welcome" : resumeStep(steps),
    moved: false,
  }))
  const { step } = position
  const moveTo = (next: OnboardingStep) => {
    setPosition({ step: next, moved: true })
  }

  const refreshIdentity = () =>
    queryClient.invalidateQueries({ queryKey: authMeQueryKey })

  const finish = useMutation({
    mutationFn: async (go: Destination) => {
      await api(UsersApiFactory).postOnboarding(userId, {
        version: CURRENT_ONBOARDING_VERSION,
      })
      await refreshIdentity()
      await go()
    },
    meta: { errorContext: "Setup could not be completed" },
  })

  const advanceFrom = (from: OnboardingStep) => {
    const next = steps[steps.indexOf(from) + 1]
    if (next === undefined) {
      finish.mutate(() => navigate({ to: "/" }))
      return
    }
    moveTo(next)
  }

  const saveBaseCurrency = useMutation({
    mutationFn: async (asset: AssetRef) => {
      await api(UsersApiFactory).postBaseAsset(userId, {
        asset_id: asset.assetId,
      })
      await refreshIdentity()
    },
    onSuccess: () => {
      advanceFrom("currency")
    },
    meta: { errorContext: "Your base currency could not be saved" },
  })

  const saveAiFeatures = useSetAiFeatures(userId)

  const goTo: Record<StartPath["id"], Destination> = {
    transaction: () => navigate({ to: "/transactions" }),
    bank: () =>
      navigate({ to: "/settings", search: { section: "connections" } }),
  }

  const finishTo = (go: Destination) =>
    finish.mutateAsync(go).catch(() => undefined)

  const previousStep = steps[steps.indexOf(step) - 1]
  const onBack =
    previousStep === undefined
      ? undefined
      : () => {
          moveTo(previousStep)
        }

  return (
    <AuthShell>
      <StepMovedContext value={position.moved}>
        {step === "welcome" ? (
          <WelcomeStep
            onContinue={() => {
              advanceFrom("welcome")
            }}
          />
        ) : null}

        {step === "currency" ? (
          <Suspense fallback={<LoadingState label="Loading currencies" />}>
            <BaseCurrencyStep
              onConfirm={(asset) =>
                saveBaseCurrency.mutateAsync(asset).catch(() => undefined)
              }
              isSubmitting={saveBaseCurrency.isPending}
              onBack={onBack}
            />
          </Suspense>
        ) : null}

        {step === "ai" ? (
          <AiFeaturesStep
            onChoose={(enabled) =>
              saveAiFeatures
                .mutateAsync(enabled)
                .then(() => {
                  advanceFrom("ai")
                })
                .catch(() => undefined)
            }
            isSubmitting={saveAiFeatures.isPending || finish.isPending}
            onBack={onBack}
          />
        ) : null}

        {step === "start" ? (
          <StartStep
            onChoose={(id) => finishTo(goTo[id])}
            onSkip={() => finishTo(() => navigate({ to: "/" }))}
            isSubmitting={finish.isPending}
            onBack={onBack}
          />
        ) : null}
      </StepMovedContext>
    </AuthShell>
  )
}
