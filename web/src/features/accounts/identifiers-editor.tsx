import { useRef } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import type { AccountIdentifierKind } from "@/api"
import { Row, Stack } from "@/components/primitives"

import type { AccountFieldErrors, IdentifierDraft } from "./account-form"
import {
  IDENTIFIER_KIND_LABELS,
  IDENTIFIER_KIND_PLACEHOLDERS,
  IDENTIFIER_KINDS,
  identifierRowErrors,
  newIdentifierDraft,
} from "./account-form"

const KIND_ITEMS = IDENTIFIER_KINDS.map((kind) => ({
  value: kind,
  label: IDENTIFIER_KIND_LABELS[kind],
}))

function IdentifierRow({
  draft,
  index,
  errors,
  onChange,
  onRemove,
}: {
  draft: IdentifierDraft
  index: number
  errors: readonly string[]
  onChange: (next: IdentifierDraft) => void
  onRemove: () => void
}) {
  const kindLabel = IDENTIFIER_KIND_LABELS[draft.kind]

  return (
    <Row gap={2} align="start" wrap>
      <Select<AccountIdentifierKind>
        items={KIND_ITEMS}
        value={draft.kind}
        onValueChange={(next) => {
          if (next === null) return
          onChange({ ...draft, kind: next, value: "" })
        }}
      >
        <SelectTrigger aria-label={`Identifier ${String(index + 1)} type`}>
          <SelectValue />
          <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
        </SelectTrigger>
        <SelectContent>
          {KIND_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
              <SelectItemIndicator>
                <CheckIcon className="pointer-events-none" />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Field invalid={errors.length > 0 ? true : undefined}>
        <Input
          aria-label={kindLabel}
          value={draft.value}
          spellCheck={false}
          autoComplete="off"
          placeholder={IDENTIFIER_KIND_PLACEHOLDERS[draft.kind]}
          onValueChange={(value) => {
            onChange({ ...draft, value })
          }}
        />
        {errors.map((message) => (
          <FieldError key={message} match>
            {message}
          </FieldError>
        ))}
      </Field>
      <Button onClick={onRemove}>
        Remove<span data-slot="visually-hidden"> {kindLabel}</span>
      </Button>
    </Row>
  )
}

export function IdentifiersEditor({
  identifiers,
  errors,
  onChange,
}: {
  identifiers: readonly IdentifierDraft[]
  errors: AccountFieldErrors
  onChange: (next: readonly IdentifierDraft[]) => void
}) {
  const addButton = useRef<HTMLButtonElement>(null)

  return (
    <FieldSet>
      <FieldLegend>Identifiers</FieldLegend>
      <FieldDescription>
        Used to match imported transactions to this account.
      </FieldDescription>
      <Stack gap={3}>
        {identifiers.map((draft, index) => (
          <IdentifierRow
            key={draft.key}
            draft={draft}
            index={index}
            errors={identifierRowErrors(errors, index)}
            onChange={(next) => {
              onChange(
                identifiers.map((entry) =>
                  entry.key === draft.key ? next : entry
                )
              )
            }}
            onRemove={() => {
              addButton.current?.focus()
              onChange(identifiers.filter((entry) => entry.key !== draft.key))
            }}
          />
        ))}
        <Row>
          <Button
            ref={addButton}
            onClick={() => {
              onChange([...identifiers, newIdentifierDraft()])
            }}
          >
            Add identifier
          </Button>
        </Row>
      </Stack>
    </FieldSet>
  )
}
