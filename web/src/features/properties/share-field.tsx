import { useMemo } from "react"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import {
  createNumberInputController,
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
} from "@ui-sdk/react/number-input"

export function ShareField({
  value,
  error,
  description,
  onChange,
}: {
  value: string
  error: string | undefined
  description?: string
  onChange: (value: string) => void
}) {
  const controller = useMemo(() => createNumberInputController(), [])

  return (
    <Field invalid={error === undefined ? undefined : true}>
      <FieldLabel>Your share (%)</FieldLabel>
      <NumberInput
        controller={controller}
        value={value === "" ? null : Number(value)}
        min={0}
        max={100}
        step={0.0001}
        largeStep={1}
        onValueChange={(next) => {
          onChange(next === null ? "" : String(next))
        }}
      >
        <NumberInputGroup>
          {/* Committed values snap to `step`, so it stays fine enough for 33.3333%; the
              plain arrows move by whole percents instead. */}
          <NumberInputControl
            onKeyDown={(event) => {
              if (event.altKey || event.shiftKey || event.metaKey) return
              if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
              event.preventDefault()
              const options = { large: true, event: event.nativeEvent }
              if (event.key === "ArrowUp") controller.increment(options)
              else controller.decrement(options)
            }}
          />
        </NumberInputGroup>
      </NumberInput>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      {error === undefined ? null : <FieldError match>{error}</FieldError>}
    </Field>
  )
}
