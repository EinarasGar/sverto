import { Button } from "@ui-sdk/react/button"

import { StepFrame } from "./step-layout"

export function WelcomeStep({ onContinue }: { onContinue: () => void }) {
  return (
    <StepFrame
      title="Welcome to Sverto"
      busy={false}
      actions={
        <Button
          type="submit"
          data-variant="solid"
          onClick={(event) => {
            event.preventDefault()
            onContinue()
          }}
        >
          Start setup
        </Button>
      }
    />
  )
}
