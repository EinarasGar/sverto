import { useMemo, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxStatus,
  ComboboxTrigger,
} from "@ui-sdk/react/combobox"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import type { PickerOption, PickerSearch } from "./entity-picker-options"
import {
  groupPickerOptions,
  PICKER_EMPTY,
  PICKER_LOAD_MORE,
  PICKER_OPEN,
  PICKER_SEARCHING,
  pickerOptionMatches,
  pickerStatusLine,
} from "./entity-picker-options"

interface EntityPickerProps {
  value: string | null
  onValueChange: (value: string | null) => void
  options: readonly PickerOption[]
  placeholder: string
  id?: string
  label?: string
  describedBy?: string
  invalid?: boolean
  disabled?: boolean
  emptyLabel?: string
  search?: PickerSearch
}

function keywordsOf(option: PickerOption): string[] {
  return [
    ...(option.subLabel === undefined ? [] : [option.subLabel]),
    ...(option.keywords ?? []),
  ]
}

function OptionItem({ option }: { option: PickerOption }) {
  const subLabel =
    option.subLabel === undefined || option.subLabel === option.label
      ? null
      : option.subLabel
  return (
    <ComboboxItem
      value={option.value}
      label={option.label}
      keywords={keywordsOf(option)}
    >
      {option.media}
      <span>{option.label}</span>
      {subLabel === null ? null : (
        <span className="truncate text-muted-foreground">{subLabel}</span>
      )}
      <ComboboxItemIndicator>
        <CheckIcon className="pointer-events-none" />
      </ComboboxItemIndicator>
    </ComboboxItem>
  )
}

export function EntityPicker({
  value,
  onValueChange,
  options,
  placeholder,
  id,
  label,
  describedBy,
  invalid = false,
  disabled = false,
  emptyLabel = PICKER_EMPTY,
  search,
}: EntityPickerProps) {
  const grouped = options.some(
    (option) => option.group !== undefined && option.group !== ""
  )
  const groups = useMemo(() => groupPickerOptions(options), [options])
  const labels = useMemo(
    () => new Map(options.map((option) => [option.value, option.label])),
    [options]
  )
  // A search can leave the chosen option out of the list; its label must outlive that.
  const [chosen, setChosen] = useState<{ value: string; label: string }>()
  const listed = value === null ? undefined : labels.get(value)
  if (
    value !== null &&
    listed !== undefined &&
    (chosen?.value !== value || chosen.label !== listed)
  ) {
    setChosen({ value, label: listed })
  }
  const media =
    value === null
      ? undefined
      : options.find((option) => option.value === value)?.media
  const labelOf = (item: string) =>
    labels.get(item) ?? (item === chosen?.value ? chosen.label : item)
  const status = pickerStatusLine(options.length, search)

  return (
    <Combobox<string>
      value={value}
      onValueChange={(next) => {
        onValueChange(next ?? null)
      }}
      onQueryChange={(next, details) => {
        search?.onQueryChange(details.reason === "input-change" ? next : "")
      }}
      itemToLabel={labelOf}
      filter={
        search === undefined
          ? (item, query) =>
              pickerOptionMatches(
                {
                  value: item.value,
                  label: item.label,
                  keywords: item.keywords ?? [],
                },
                query
              )
          : false
      }
      status={search?.pending === true ? "loading" : "idle"}
      onLoadMore={search?.hasMore === true ? search.onLoadMore : undefined}
      autoHighlight
      disabled={disabled}
    >
      <div data-slot="entity-picker">
        {media === undefined ? null : (
          <span data-slot="input-group-addon">{media}</span>
        )}
        <ComboboxInput
          placeholder={placeholder}
          {...(id === undefined ? {} : { id })}
          {...(label === undefined ? {} : { "aria-label": label })}
          {...(describedBy === undefined
            ? {}
            : { "aria-describedby": describedBy })}
          {...(invalid ? { "aria-invalid": true } : {})}
        />
        <ComboboxTrigger aria-label={PICKER_OPEN}>
          <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
        </ComboboxTrigger>
      </div>
      <ComboboxContent>
        <ComboboxEmpty>
          {search?.pending === true ? PICKER_SEARCHING : emptyLabel}
        </ComboboxEmpty>
        <ComboboxList>
          {grouped
            ? groups.map((group) => (
                <ComboboxGroup key={group.value}>
                  {group.label === "" ? null : (
                    <ComboboxGroupLabel>{group.label}</ComboboxGroupLabel>
                  )}
                  {group.items.map((option) => (
                    <OptionItem key={option.value} option={option} />
                  ))}
                </ComboboxGroup>
              ))
            : options.map((option) => (
                <OptionItem key={option.value} option={option} />
              ))}
        </ComboboxList>
        {status === null ? null : <ComboboxStatus>{status}</ComboboxStatus>}
        {search?.hasMore === true ? (
          <Button onClick={search.onLoadMore}>{PICKER_LOAD_MORE}</Button>
        ) : null}
      </ComboboxContent>
    </Combobox>
  )
}
