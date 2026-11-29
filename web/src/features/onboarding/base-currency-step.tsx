import { useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"

import type { AssetRef } from "@/lib/domain/refs"
import { assetLabel } from "@/lib/domain/refs"
import { EntityPicker } from "@/components/primitives"

import { useCurrencyAssets } from "./currency-assets"
import { StepFrame } from "./step-layout"

export function BaseCurrencyStep({
  onConfirm,
  isSubmitting,
  onBack,
}: {
  onConfirm: (asset: AssetRef) => Promise<unknown>
  isSubmitting: boolean
  onBack?: (() => void) | undefined
}) {
  const currencies = useCurrencyAssets()
  const [selected, setSelected] = useState<string | null>(null)
  const chosen =
    currencies.find((asset) => String(asset.assetId) === selected) ?? null

  return (
    <StepFrame
      title="Choose your base currency"
      onBack={onBack}
      busy={isSubmitting}
      actions={
        <Button
          type="submit"
          data-variant="solid"
          disabled={chosen === null}
          onClick={(event) => {
            event.preventDefault()
            return chosen === null ? undefined : onConfirm(chosen)
          }}
        >
          Continue
        </Button>
      }
    >
      <Field disabled={isSubmitting}>
        <FieldLabel>Base currency</FieldLabel>
        <EntityPicker
          value={selected}
          onValueChange={setSelected}
          options={currencies.map((asset) => ({
            value: String(asset.assetId),
            label: assetLabel(asset),
            ...(asset.name === null ? {} : { subLabel: asset.name }),
          }))}
          placeholder="Search currencies"
          emptyLabel="No currencies match."
          disabled={isSubmitting}
        />
        <FieldDescription>
          Every total is converted into it. You can change it later in Settings.
        </FieldDescription>
      </Field>
    </StepFrame>
  )
}
