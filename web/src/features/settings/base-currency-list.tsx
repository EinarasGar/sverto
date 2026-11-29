import { useMemo } from "react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command"

import { useUserId } from "@/auth"
import {
  localeCurrencyCode,
  orderCurrencies,
} from "@/lib/domain/currency-order"
import type { AssetRef } from "@/lib/domain/refs"
import { assetDisplayName, assetLabel } from "@/lib/domain/refs"
import { toast } from "@/components/primitives"
import { useCurrencyAssets } from "@/features/onboarding/currency-assets"
import { useRequiredBaseAssetId } from "@/features/portfolio/api"

import { useSetBaseCurrency } from "./api"

function CurrencyItem({
  currency,
  current,
  disabled,
}: {
  currency: AssetRef
  current: boolean
  disabled: boolean
}) {
  const code = assetLabel(currency)
  const name = assetDisplayName(currency)
  return (
    <CommandItem
      value={String(currency.assetId)}
      label={code}
      keywords={[name]}
      disabled={disabled}
    >
      <span data-slot="currency-code">{code}</span>
      {name === code ? null : <span data-slot="currency-name">{name}</span>}
      {current ? (
        <span data-slot="badge" data-variant="secondary">
          Current
        </span>
      ) : null}
    </CommandItem>
  )
}

export function BaseCurrencyList() {
  const baseAssetId = useRequiredBaseAssetId()
  const setBaseCurrency = useSetBaseCurrency(useUserId())
  const currencies = useCurrencyAssets()

  // The currency in use leads the list when it is not one of the suggested ones anyway.
  const { suggested, others } = useMemo(() => {
    const ordered = orderCurrencies(
      currencies,
      localeCurrencyCode(navigator.languages)
    )
    const current = ordered.others.find(
      (currency) => currency.assetId === baseAssetId
    )
    if (current === undefined) return ordered
    return {
      suggested: [current, ...ordered.suggested],
      others: ordered.others.filter((currency) => currency !== current),
    }
  }, [currencies, baseAssetId])

  const item = (currency: AssetRef) => (
    <CurrencyItem
      key={currency.assetId}
      currency={currency}
      current={currency.assetId === baseAssetId}
      disabled={setBaseCurrency.isPending}
    />
  )

  return (
    <Command
      filter="contains"
      defaultValue={String(baseAssetId)}
      onAction={(value) => {
        const chosen = currencies.find(
          (currency) => String(currency.assetId) === value
        )
        if (chosen === undefined || chosen.assetId === baseAssetId) return
        setBaseCurrency.mutate(
          { assetId: chosen.assetId },
          {
            onSuccess: () => {
              toast.add({
                type: "success",
                title: `Base currency changed to ${assetLabel(chosen)}`,
              })
            },
          }
        )
      }}
    >
      <CommandInput
        aria-label="Search currencies"
        placeholder="Search currencies"
      />
      <CommandEmpty>No currencies match.</CommandEmpty>
      <CommandList>
        {suggested.length === 0 ? null : (
          <CommandGroup>
            <CommandGroupLabel>Suggested</CommandGroupLabel>
            {suggested.map(item)}
          </CommandGroup>
        )}
        <CommandGroup>
          <CommandGroupLabel>All currencies</CommandGroupLabel>
          {others.map(item)}
        </CommandGroup>
      </CommandList>
    </Command>
  )
}
