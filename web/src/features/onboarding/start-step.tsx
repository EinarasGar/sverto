import { Button } from "@ui-sdk/react/button"

import { Row } from "@/components/primitives"

import { START_PATHS, type StartPath } from "./start-paths"
import { StepFrame } from "./step-layout"

export function StartStep({
  onChoose,
  onSkip,
  onBack,
  isSubmitting,
}: {
  onChoose: (path: StartPath["id"]) => Promise<unknown>
  onSkip: () => Promise<unknown>
  onBack?: (() => void) | undefined
  isSubmitting: boolean
}) {
  return (
    <StepFrame
      title="Add your first data"
      onBack={onBack}
      busy={isSubmitting}
      actions={
        <Button
          type="submit"
          disabled={isSubmitting}
          focusableWhenDisabled
          onClick={(event) => {
            event.preventDefault()
            return onSkip()
          }}
        >
          Skip
        </Button>
      }
    >
      <Row wrap>
        {START_PATHS.map((path) => (
          <Button
            key={path.id}
            disabled={isSubmitting}
            focusableWhenDisabled
            onClick={() => onChoose(path.id)}
          >
            {path.title}
          </Button>
        ))}
      </Row>
    </StepFrame>
  )
}
