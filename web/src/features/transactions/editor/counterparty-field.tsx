import { useState } from "react"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "@ui-sdk/react/autocomplete"
import { Field, FieldLabel } from "@ui-sdk/react/field"

import type { CounterpartySide } from "@/lib/domain/transaction-types"
import { COUNTERPARTY_LABELS } from "@/lib/domain/transaction-types"
import type { UserId } from "@/lib/query"

import { useCounterpartySuggestions } from "../api"
import { COUNTERPARTY_MAX, COUNTERPARTY_PLACEHOLDERS } from "./copy"
import { FieldMessages } from "./fields"

// Any text is a valid name, so nothing is highlighted until an arrow key moves there:
// Enter keeps what was typed, and a list with nothing to offer stays shut.
export function CounterpartyField({
  userId,
  side,
  value,
  onChange,
  errors,
}: {
  userId: UserId
  side: CounterpartySide
  value: string
  onChange: (value: string) => void
  errors: readonly string[]
}) {
  const [open, setOpen] = useState(false)
  const suggestions = useCounterpartySuggestions(userId, value)

  return (
    <Field invalid={errors.length > 0 ? true : undefined}>
      <FieldLabel>{COUNTERPARTY_LABELS[side]}</FieldLabel>
      <Autocomplete
        value={value}
        onValueChange={(next) => {
          onChange(next)
        }}
        open={open && suggestions.names.length > 0}
        onOpenChange={(next) => {
          setOpen(next)
        }}
        openOnFocus
        filter={false}
        status={suggestions.pending ? "loading" : "idle"}
        onLoadMore={suggestions.loadMore}
      >
        <AutocompleteInput
          placeholder={COUNTERPARTY_PLACEHOLDERS[side]}
          maxLength={COUNTERPARTY_MAX}
        />
        <AutocompleteContent>
          <AutocompleteList>
            {suggestions.names.map((name) => (
              <AutocompleteItem key={name} value={name}>
                {name}
              </AutocompleteItem>
            ))}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <FieldMessages errors={errors} />
    </Field>
  )
}
