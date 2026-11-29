import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible"
import { ChevronRightIcon } from "lucide-react"

import { workSummary, type ToolPart } from "../api"
import {
  WORK_NO_RESULT,
  WORK_PARAMETERS,
  WORK_RESULT,
  WORK_RUNNING,
  workLineLabel,
} from "../copy"
import { Spinner } from "./spinner"

function pretty(value: unknown): string {
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2)
    } catch {
      return value
    }
  }
  try {
    return JSON.stringify(value, null, 2) ?? ""
  } catch {
    return ""
  }
}

function hasParameters(input: unknown): boolean {
  if (input === undefined || input === null) return false
  if (typeof input === "object") return Object.keys(input).length > 0
  return true
}

function StepDetails({ step, named }: { step: ToolPart; named: boolean }) {
  return (
    <div data-slot="myra-step">
      {named ? <code data-slot="myra-step-name">{step.name}</code> : null}
      {hasParameters(step.input) ? (
        <>
          <p data-slot="myra-step-label">{WORK_PARAMETERS}</p>
          <pre data-slot="myra-code">{pretty(step.input)}</pre>
        </>
      ) : null}
      <p data-slot="myra-step-label">{WORK_RESULT}</p>
      {step.phase === "done" ? (
        <pre data-slot="myra-code">{pretty(step.output)}</pre>
      ) : (
        <p data-slot="myra-step-note">
          {step.phase === "running" ? WORK_RUNNING : WORK_NO_RESULT}
        </p>
      )}
    </div>
  )
}

export function WorkLine({ steps }: { steps: readonly ToolPart[] }) {
  const summary = workSummary(steps)
  return (
    <Collapsible>
      <CollapsibleTrigger>
        {summary.running ? (
          <Spinner />
        ) : (
          <ChevronRightIcon aria-hidden="true" />
        )}
        {workLineLabel(summary)}
      </CollapsibleTrigger>
      <CollapsiblePanel>
        {steps.map((step) => (
          <StepDetails key={step.callId} step={step} named={steps.length > 1} />
        ))}
      </CollapsiblePanel>
    </Collapsible>
  )
}
