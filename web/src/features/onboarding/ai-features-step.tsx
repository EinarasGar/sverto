import { Button } from "@ui-sdk/react/button"

import {
  AI_FEATURES_FOOTER,
  AI_FEATURES_INTRO,
  AI_FEATURES_TITLE,
  AiFeaturesSharedData,
  KEEP_AI_FEATURES_OFF,
  PrivacyPolicyLink,
  TURN_ON_AI_FEATURES,
} from "@/features/ai-features"

import { StepFrame } from "./step-layout"

export function AiFeaturesStep({
  onChoose,
  onBack,
  isSubmitting,
}: {
  onChoose: (enabled: boolean) => Promise<unknown>
  onBack?: (() => void) | undefined
  isSubmitting: boolean
}) {
  return (
    <StepFrame
      title={AI_FEATURES_TITLE}
      onBack={onBack}
      busy={isSubmitting}
      actions={
        <>
          <Button
            type="submit"
            data-variant="solid"
            disabled={isSubmitting}
            focusableWhenDisabled
            onClick={(event) => {
              event.preventDefault()
              return onChoose(true)
            }}
          >
            {TURN_ON_AI_FEATURES}
          </Button>
          <Button
            disabled={isSubmitting}
            focusableWhenDisabled
            onClick={() => onChoose(false)}
          >
            {KEEP_AI_FEATURES_OFF}
          </Button>
        </>
      }
    >
      <p>{AI_FEATURES_INTRO}</p>
      <AiFeaturesSharedData />
      <p>
        {AI_FEATURES_FOOTER} <PrivacyPolicyLink />
      </p>
    </StepFrame>
  )
}
