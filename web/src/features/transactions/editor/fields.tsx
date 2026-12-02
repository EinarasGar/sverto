import { useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { parseISO, subDays } from "date-fns"
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  createDatePickerController,
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker"
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { DEFAULT_LOCALE, formatDateStamp } from "@/lib/format"
import type { PickerOption, PickerSearch } from "@/components/primitives"
import { EntityPicker, Row } from "@/components/primitives"

import { isoDay, parseEditorDate } from "./date-input"

export type FieldOption = PickerOption

export const DATE_UNREADABLE = "Enter a date."

interface FieldFrameProps {
  label: string
  errors?: readonly string[]
}

export function FieldMessages({ errors }: { errors: readonly string[] }) {
  return errors.length > 0 ? (
    <FieldError match>{errors.join(" ")}</FieldError>
  ) : null
}

export function SelectField({
  label,
  errors = [],
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  emptyLabel,
  search,
}: FieldFrameProps & {
  value: string
  onChange: (value: string) => void
  options: readonly FieldOption[]
  placeholder: string
  disabled?: boolean
  emptyLabel?: string
  search?: PickerSearch
}) {
  const invalid = errors.length > 0
  return (
    <Field invalid={invalid ? true : undefined} disabled={disabled}>
      <FieldLabel>{label}</FieldLabel>
      <EntityPicker
        value={value === "" ? null : value}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        invalid={invalid}
        {...(emptyLabel === undefined ? {} : { emptyLabel })}
        {...(search === undefined ? {} : { search })}
        onValueChange={(next) => {
          onChange(next ?? "")
        }}
      />
      <FieldMessages errors={errors} />
    </Field>
  )
}

export function TextField({
  label,
  errors = [],
  value,
  onChange,
  placeholder,
  maxLength,
  disabled = false,
}: FieldFrameProps & {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
  disabled?: boolean
}) {
  return (
    <Field invalid={errors.length > 0 ? true : undefined} disabled={disabled}>
      <FieldLabel>{label}</FieldLabel>
      <Input
        value={value}
        {...(placeholder === undefined ? {} : { placeholder })}
        {...(maxLength === undefined ? {} : { maxLength })}
        onValueChange={(next) => {
          onChange(next)
        }}
      />
      <FieldMessages errors={errors} />
    </Field>
  )
}

export interface DateFieldProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  error?: string
  required?: boolean
  disabled?: boolean
  min?: string
  max?: string
  id?: string
  name?: string
}

function dayStamp(value: string): string {
  return formatDateStamp(parseISO(value), { year: "always" })
}

function outOfRange(
  value: string,
  min: string | undefined,
  max: string | undefined
): string | null {
  if (max !== undefined && value > max) {
    return `Enter a date on or before ${dayStamp(max)}.`
  }
  if (min !== undefined && value < min) {
    return `Enter a date on or after ${dayStamp(min)}.`
  }
  return null
}

interface Refusal {
  readonly error: string
  readonly held: string | null
}

export function DateField({
  label,
  value,
  onValueChange,
  error,
  required = false,
  disabled = false,
  min,
  max,
  id,
  name,
}: DateFieldProps) {
  const controller = useMemo(() => createDatePickerController(), [])
  const inputRef = useRef<HTMLInputElement>(null)
  const committed = useRef(false)
  const [refusal, setRefusal] = useState<Refusal | null>(null)
  if (refusal !== null && value !== "") setRefusal(null)
  const today = new Date()
  const todayValue = isoDay(today)
  const yesterdayValue = isoDay(subDays(today, 1))
  const shownError = refusal?.error ?? error

  // Date Picker keeps its previous date when it refuses the typed text, so the form would
  // save a date the field no longer shows: the form gets "" instead, while the picker holds
  // the old date only so the refused text stays on screen to be corrected.
  // Once the picker has committed, its value and text read stale until React renders, so the
  // fallback below would hand the form the old date again.
  const settle = () => {
    queueMicrotask(() => {
      const input = inputRef.current
      if (input === null) return
      if (committed.current) {
        committed.current = false
        return
      }
      const text = input.value.trim()
      const picked = controller.getValue()
      if (text === "") {
        setRefusal(null)
        return
      }
      if (input.validity.valid) {
        setRefusal(null)
        if (typeof picked === "string" && picked !== value)
          onValueChange(picked)
        return
      }
      const parsed = parseEditorDate(text, new Date())
      const day =
        parsed.date === null ? null : isoDay(new Date(parsed.date * 1000))
      const problem = day === null ? DATE_UNREADABLE : outOfRange(day, min, max)
      if (day !== null && problem === null) {
        if (picked === day) flushSync(() => controller.clear())
        if (controller.setValue(day)) {
          committed.current = false
          return
        }
      }
      setRefusal({
        error: problem ?? DATE_UNREADABLE,
        held: typeof picked === "string" ? picked : null,
      })
      onValueChange("")
    })
  }

  return (
    <Field
      invalid={shownError === undefined ? undefined : true}
      disabled={disabled}
      {...(name === undefined ? {} : { name })}
    >
      <FieldLabel>{label}</FieldLabel>
      <DatePicker
        controller={controller}
        locale={DEFAULT_LOCALE}
        value={value === "" ? (refusal?.held ?? null) : value}
        required={required}
        disabled={disabled}
        {...(min === undefined ? {} : { min })}
        {...(max === undefined ? {} : { max })}
        onValueChange={(next) => {
          committed.current = true
          setRefusal(null)
          onValueChange(typeof next === "string" ? next : "")
        }}
        onOpenChange={(open) => {
          if (!open) settle()
        }}
      >
        <Row>
          <DatePickerInput
            ref={inputRef}
            {...(id === undefined ? {} : { id })}
            onKeyDown={(event) => {
              if (event.key === "Enter") settle()
            }}
            onBlur={settle}
          />
          <DatePickerTrigger aria-label="Calendar">
            <CalendarIcon />
          </DatePickerTrigger>
        </Row>
        <DatePickerContent>
          <Row justify="between">
            <CalendarPrevious>
              <ChevronLeftIcon className="size-4" />
            </CalendarPrevious>
            <CalendarHeading />
            <CalendarNext>
              <ChevronRightIcon className="size-4" />
            </CalendarNext>
          </Row>
          <CalendarGrid>
            <CalendarWeekdays>
              {(index) => <CalendarWeekday index={index} />}
            </CalendarWeekdays>
            <CalendarWeeks>
              {(cell) => <CalendarDay value={cell.date} />}
            </CalendarWeeks>
          </CalendarGrid>
          <Row>
            <DatePickerPreset value={todayValue}>Today</DatePickerPreset>
            <DatePickerPreset value={yesterdayValue}>
              Yesterday
            </DatePickerPreset>
          </Row>
        </DatePickerContent>
      </DatePicker>
      {shownError === undefined ? (
        <FieldError match="valueMissing">{DATE_UNREADABLE}</FieldError>
      ) : (
        <FieldError match>{shownError}</FieldError>
      )}
    </Field>
  )
}
