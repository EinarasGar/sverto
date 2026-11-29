import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIcon,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
  SelectValueIcon,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import {
  isTransactionTypeTag,
  TRANSACTION_TYPE_GROUPS,
} from "@/lib/domain/transaction-types"

import { TYPE_ICONS } from "../explore/type-icons"
import { TYPE_HINTS, TYPE_LABEL } from "./copy"

// Each type carries the icon its ledger rows carry, and one line saying what happened.
export function TypeSelect({
  value,
  onChange,
}: {
  value: TransactionTypeTag
  onChange: (type: TransactionTypeTag) => void
}) {
  return (
    <Field>
      <FieldLabel>{TYPE_LABEL}</FieldLabel>
      <Select
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string" && isTransactionTypeTag(next)) {
            onChange(next)
          }
        }}
      >
        <SelectTrigger>
          <SelectValueIcon />
          <SelectValue />
          <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
        </SelectTrigger>
        <SelectContent>
          {TRANSACTION_TYPE_GROUPS.map((group) => (
            <SelectGroup key={group.id}>
              <SelectGroupLabel>{group.name}</SelectGroupLabel>
              {group.types.map((config) => {
                const Icon = TYPE_ICONS[config.type]
                return (
                  <SelectItem
                    key={config.type}
                    value={config.type}
                    label={config.name}
                  >
                    <SelectItemIcon>
                      <Icon aria-hidden="true" />
                    </SelectItemIcon>
                    <span data-slot="item-content">
                      <span data-slot="item-title">{config.name}</span>
                      <span data-slot="item-description">
                        {TYPE_HINTS[config.type]}
                      </span>
                    </span>
                    <SelectItemIndicator>
                      <CheckIcon className="pointer-events-none" />
                    </SelectItemIndicator>
                  </SelectItem>
                )
              })}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
