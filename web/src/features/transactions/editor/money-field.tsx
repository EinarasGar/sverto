import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"

import { MINUS } from "@/lib/format"

import { moneyText, parseMoney } from "./money"

// A text input rather than Number Input: that reads the text in the page's locale, so the
// comma in "1,50" would be a thousands separator. The draft keeps what was typed, and
// parseMoney reads it the way the ledger saves it.
export function MoneyField({
  label,
  value,
  onChange,
  errors = [],
  sign,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  errors?: readonly string[]
  sign?: "in" | "out"
  placeholder?: string
}) {
  const invalid = errors.length > 0

  const settle = () => {
    const parsed = parseMoney(value)
    if (parsed === null) return
    const text = moneyText(parsed)
    if (text !== value) onChange(text)
  }

  const input = (
    <Input
      value={value}
      inputMode="decimal"
      autoComplete="off"
      {...(placeholder === undefined ? {} : { placeholder })}
      onValueChange={onChange}
      onBlur={settle}
      onKeyDown={(event) => {
        if (event.key === "Enter") settle()
      }}
    />
  )

  return (
    <Field invalid={invalid ? true : undefined}>
      <FieldLabel>{label}</FieldLabel>
      {sign === undefined ? (
        input
      ) : (
        <div data-slot="input-group">
          <span data-slot="input-group-addon" aria-hidden="true">
            {sign === "in" ? (
              <span data-slot="figure" data-trend="gain">
                +
              </span>
            ) : (
              MINUS
            )}
          </span>
          {input}
        </div>
      )}
      {invalid ? <FieldError match>{errors.join(" ")}</FieldError> : null}
    </Field>
  )
}
