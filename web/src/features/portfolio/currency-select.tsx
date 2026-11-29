/* eslint-disable react-refresh/only-export-components */
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import type { AssetRef } from "@/lib/domain/refs"
import { assetLabel } from "@/lib/domain/refs"

// The currencies the page can be shown in: the user's base currency first, then the
// currency the asset is priced in, then its other pairs.
export function currencyChoices(
  base: AssetRef,
  native: AssetRef | null,
  pairs: readonly AssetRef[]
): AssetRef[] {
  const others = [...pairs].sort((a, b) =>
    assetLabel(a).localeCompare(assetLabel(b))
  )
  const seen = new Set<number>()
  return [base, ...(native === null ? [] : [native]), ...others].filter(
    (currency) => {
      if (seen.has(currency.assetId)) return false
      seen.add(currency.assetId)
      return true
    }
  )
}

export function CurrencySelect({
  choices,
  value,
  onValueChange,
}: {
  choices: readonly AssetRef[]
  value: AssetRef
  onValueChange: (assetId: number) => void
}) {
  return (
    <Select<string>
      value={String(value.assetId)}
      onValueChange={(next) => {
        if (next !== null) onValueChange(Number(next))
      }}
      items={choices.map((currency) => ({
        value: String(currency.assetId),
        label: assetLabel(currency),
      }))}
    >
      <SelectTrigger aria-label="Currency">
        <SelectValue />
        <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
      </SelectTrigger>
      <SelectContent align="end">
        {choices.map((currency) => (
          <SelectItem key={currency.assetId} value={String(currency.assetId)}>
            {assetLabel(currency)}
            {currency.name === null ? null : (
              <span data-slot="cell-note">{currency.name}</span>
            )}
            <SelectItemIndicator>
              <CheckIcon className="pointer-events-none" />
            </SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
