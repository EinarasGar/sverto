import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
} from "@ui-sdk/react/combobox"
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker"
import { Input } from "@ui-sdk/react/input"
import {
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListFilterIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import { EntityPicker, Row, type PickerOption } from "@/components/primitives"
import { DEFAULT_LOCALE } from "@/lib/format"

import { GROUP_SEARCH_DEBOUNCE_MS } from "../grouping"

function settledQuery(text: string): string | undefined {
  const trimmed = text.trim()
  return trimmed === "" ? undefined : trimmed
}

export function SearchField({
  query,
  onQueryChange,
}: {
  query: string | undefined
  onQueryChange: (query: string | undefined) => void
}) {
  const [text, setText] = useState(query ?? "")
  const [synced, setSynced] = useState(query)
  const [written, setWritten] = useState(query)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const field = useRef<HTMLInputElement>(null)

  if (query !== synced) {
    setSynced(query)
    if (query !== written) {
      setWritten(query)
      setText(query ?? "")
    }
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const commit = (value: string) => {
    clearTimeout(timer.current)
    const next = settledQuery(value)
    if (next === written) return
    setWritten(next)
    onQueryChange(next)
  }

  return (
    <div role="search" data-slot="ledger-search">
      <div data-slot="input-group">
        <span data-slot="input-group-addon">
          <SearchIcon aria-hidden="true" />
        </span>
        <Input
          ref={field}
          enterKeyHint="search"
          aria-label="Search descriptions and names"
          placeholder="Search descriptions and names"
          value={text}
          onValueChange={(value) => {
            setText(value)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => {
              commit(value)
            }, GROUP_SEARCH_DEBOUNCE_MS)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit(event.currentTarget.value)
          }}
        />
        {text === "" ? null : (
          <button
            type="button"
            data-slot="input-group-button"
            onClick={() => {
              setText("")
              commit("")
              field.current?.focus()
            }}
          >
            <XIcon aria-hidden="true" />
            <span data-slot="visually-hidden">Clear search</span>
          </button>
        )}
      </div>
    </div>
  )
}

export interface FilterOption {
  readonly value: string
  readonly label: string
}

// A searchable checklist: every ticked option is a chip in the field.
export function MultiFilter({
  label,
  placeholder,
  options,
  value,
  onValueChange,
}: {
  label: string
  placeholder: string
  options: readonly FilterOption[]
  value: readonly string[]
  onValueChange: (next: string[]) => void
}) {
  const labels = useMemo(
    () => new Map(options.map((option) => [option.value, option.label])),
    [options]
  )
  return (
    <Combobox<string, true>
      multiple
      value={[...value]}
      onValueChange={(next) => {
        onValueChange(next)
      }}
      itemToLabel={(item) => labels.get(item) ?? item}
      autoHighlight
    >
      <div data-slot="field">
        <ComboboxLabel>{label}</ComboboxLabel>
        <ComboboxChips>
          <ComboboxValue>
            {(state) =>
              (state.value as string[]).map((item, index) => (
                <ComboboxChip key={item} value={item}>
                  {state.labels[index]}
                  <ComboboxChipRemove
                    aria-label={`Remove ${state.labels[index] ?? item}`}
                  >
                    <XIcon aria-hidden="true" />
                  </ComboboxChipRemove>
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxInput placeholder={value.length === 0 ? placeholder : ""} />
        </ComboboxChips>
      </div>
      <ComboboxContent>
        <ComboboxEmpty>No matches</ComboboxEmpty>
        <ComboboxList>
          {options.map((option) => (
            <ComboboxItem
              key={option.value}
              value={option.value}
              label={option.label}
            >
              {option.label}
              <ComboboxItemIndicator>
                <CheckIcon className="pointer-events-none" />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

// One asset at a time: the listing matches an asset through more than its entries (a
// dividend counts for the asset that paid it), which it does for a single asset only.
export function AssetFilter({
  options,
  value,
  onValueChange,
}: {
  options: readonly PickerOption[]
  value: number | undefined
  onValueChange: (assetId: number | undefined) => void
}) {
  const named =
    value === undefined ||
    options.some((option) => option.value === String(value))
  return (
    <div data-slot="field">
      <span data-slot="field-label" aria-hidden="true">
        Asset
      </span>
      <EntityPicker
        // The field prints its text once, so a chosen asset whose name arrives after the
        // page does (from a link) needs a fresh field to show it.
        key={String(named)}
        label="Asset"
        placeholder="Any asset"
        value={value === undefined ? null : String(value)}
        options={options}
        onValueChange={(next) => {
          onValueChange(next === null ? undefined : Number(next))
        }}
      />
    </div>
  )
}

export function DateRangeFilter({
  from,
  to,
  onValueChange,
}: {
  from: string | undefined
  to: string | undefined
  onValueChange: (range: { from: string; to: string } | null) => void
}) {
  const [field, setField] = useState<HTMLElement | null>(null)
  const labelId = useId()
  return (
    <div data-slot="field" role="group" aria-labelledby={labelId}>
      <span id={labelId} data-slot="field-label">
        Date
      </span>
      <DatePicker
        mode="range"
        locale={DEFAULT_LOCALE}
        value={from === undefined || to === undefined ? null : [from, to]}
        onValueChange={(next) => {
          onValueChange(
            Array.isArray(next) ? { from: next[0], to: next[1] } : null
          )
        }}
      >
        <div data-slot="ledger-date-range" ref={setField}>
          <DatePickerInput aria-label="From date" placeholder="From" />
          <span aria-hidden="true">–</span>
          <DatePickerInput end aria-label="To date" placeholder="To" />
          <DatePickerTrigger aria-label="Calendar">
            <CalendarIcon />
          </DatePickerTrigger>
        </div>
        <DatePickerContent anchor={field} align="end">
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
        </DatePickerContent>
      </DatePicker>
    </div>
  )
}

// The button that shows and hides the filters, saying how many are set, with the way back
// to the whole ledger beside it. An asset the user arrived with is named here: it has no
// picker of its own.
export function FiltersButton({
  assetLabel,
  count,
  open,
  panelId,
  onToggle,
  onClear,
}: {
  assetLabel: string | null
  count: number
  // Null where the filters cannot be combined, so there is no panel to open.
  open: boolean | null
  panelId: string
  onToggle: () => void
  onClear: () => void
}) {
  return (
    <>
      {assetLabel === null ? null : (
        <span data-slot="badge" data-variant="secondary">
          {assetLabel}
        </span>
      )}
      {open === null ? null : (
        <Button aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
          <ListFilterIcon aria-hidden="true" />
          Filters
          {count === 0 ? null : (
            <span data-slot="badge" data-variant="secondary">
              {count}
            </span>
          )}
        </Button>
      )}
      {count === 0 ? null : (
        <Button data-variant="ghost" data-size="sm" onClick={onClear}>
          Clear filter
          <XIcon aria-hidden="true" />
        </Button>
      )}
    </>
  )
}
