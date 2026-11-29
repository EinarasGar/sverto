import { useId, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"

import { useUserId } from "@/auth"
import { Row, Stack } from "@/components/primitives"
import {
  isoDay,
  parseEditorDate,
} from "@/features/transactions/editor/date-input"
import {
  DATE_UNREADABLE,
  DateField,
} from "@/features/transactions/editor/fields"
import { moneyText, parseMoney } from "@/features/transactions/editor/money"
import { normalizeError } from "@/lib/errors"
import {
  formatDateStamp,
  formatMoney,
  quotedFractionDigits,
} from "@/lib/format"

import type { Valuation } from "./api"
import {
  useAddValuation,
  useDeleteValuation,
  useEditValuation,
  userAssetPairQueryOptions,
} from "./api"
import {
  valuationAddedToast,
  valuationDeletedToast,
  valuationRestoredToast,
  valuationSavedToast,
} from "./toasts"
import { valuedAt } from "./valuation"

const DATE_TAKEN =
  "A valuation already exists on that date. Edit it or choose another date."

interface Issues {
  value?: string | undefined
  date?: string | undefined
  form?: string | undefined
}

// One dialog adds a valuation and corrects one, for a custom asset and for a property.
// `noun` is what the figure is called there: an asset has a price, a property a value.
export function ValuationDialog({
  assetId,
  referenceId,
  currency,
  noun,
  valuation = null,
  onOpenChange,
}: {
  assetId: number
  referenceId: number
  currency: string
  noun: "Price" | "Value"
  valuation?: Valuation | null
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const pair = { assetId, referenceId }
  const add = useAddValuation(userId, { suppressGlobalError: true })
  const edit = useEditValuation(userId, { suppressGlobalError: true })
  const remove = useDeleteValuation(userId)
  const restore = useAddValuation(userId)
  const quote = useQuery({
    ...userAssetPairQueryOptions(userId, assetId, referenceId),
    enabled: valuation === null,
  }).data?.quote
  // A correction is not compared with the latest valuation, which may be itself.
  const latest = valuation === null ? (quote ?? null) : null
  const valueId = useId()
  const dateId = useId()
  const [value, setValue] = useState(
    valuation === null ? "" : moneyText(valuation.value)
  )
  const [day, setDay] = useState(() =>
    isoDay(valuation === null ? new Date() : new Date(valuation.date * 1000))
  )
  const [issues, setIssues] = useState<Issues>({})
  const [saving, setSaving] = useState(false)

  const show = (next: Issues) => {
    setIssues(next)
    const first =
      next.value !== undefined
        ? valueId
        : next.date !== undefined
          ? dateId
          : null
    if (first !== null) document.getElementById(first)?.focus()
  }

  // The field keeps what was typed and shows the amount it was read as once it is left.
  const settle = () => {
    const parsed = parseMoney(value)
    if (parsed !== null && moneyText(parsed) !== value) {
      setValue(moneyText(parsed))
    }
  }

  const submit = async () => {
    const now = new Date()
    // DateField empties its value while the text in it is not a date it accepted.
    const daySeconds = day === "" ? null : parseEditorDate(day, now).date
    const parsed = parseMoney(value)
    const amount = parsed !== null && parsed > 0 ? parsed : null
    if (daySeconds === null || amount === null) {
      show({
        ...(amount === null
          ? { value: `Enter a ${noun.toLowerCase()} above zero.` }
          : {}),
        ...(daySeconds === null ? { date: DATE_UNREADABLE } : {}),
      })
      return
    }
    setIssues({})
    setSaving(true)
    const to = { date: valuedAt(daySeconds, now, valuation), value: amount }
    try {
      if (valuation === null) await add.mutateAsync({ ...pair, valuation: to })
      else await edit.mutateAsync({ ...pair, from: valuation, to })
    } catch (error) {
      const normalized = normalizeError(error)
      show(
        normalized.kind === "conflict"
          ? { date: DATE_TAKEN }
          : { form: normalized.message }
      )
      return
    } finally {
      setSaving(false)
    }
    onOpenChange(false)
    if (valuation === null) valuationAddedToast()
    else valuationSavedToast()
  }

  // The dialog is gone by the time these settle, so they are chained on the promises
  // rather than passed as callbacks the unmounted hook would drop.
  const deleteValuation = (target: Valuation) => {
    onOpenChange(false)
    void remove
      .mutateAsync({ ...pair, date: target.date })
      .then(() => {
        valuationDeletedToast(() => {
          void restore
            .mutateAsync({ ...pair, valuation: target })
            .then(valuationRestoredToast)
            .catch(() => undefined)
        })
      })
      .catch(() => undefined)
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent>
        <form
          data-slot="valuation-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!saving) void submit()
          }}
        >
          <Stack gap={4}>
            <DialogTitle>
              {valuation === null ? "Add valuation" : "Edit valuation"}
            </DialogTitle>
            {issues.form === undefined ? null : (
              <p role="alert">{issues.form}</p>
            )}
            <Field invalid={issues.value === undefined ? undefined : true}>
              <FieldLabel>
                {noun} in {currency}
              </FieldLabel>
              <Input
                id={valueId}
                value={value}
                inputMode="decimal"
                autoComplete="off"
                onValueChange={(next) => {
                  setValue(next)
                  setIssues((current) => ({ ...current, value: undefined }))
                }}
                onBlur={settle}
              />
              {latest === null ? null : (
                <FieldDescription>
                  Last valued at{" "}
                  {formatMoney(latest.rate, {
                    currency,
                    decimals: quotedFractionDigits(latest.rate),
                  })}{" "}
                  on {formatDateStamp(latest.asOf, { year: "always" })}.
                </FieldDescription>
              )}
              {issues.value === undefined ? null : (
                <FieldError match>{issues.value}</FieldError>
              )}
            </Field>
            <DateField
              id={dateId}
              label="Valued on"
              value={day}
              max={isoDay(new Date())}
              required
              onValueChange={(next) => {
                setDay(next)
                setIssues((current) => ({ ...current, date: undefined }))
              }}
              {...(issues.date === undefined ? {} : { error: issues.date })}
            />
            <Row justify={valuation === null ? "end" : "between"} wrap>
              {valuation === null ? null : (
                <Button
                  data-variant="destructive"
                  disabled={saving}
                  onClick={() => {
                    deleteValuation(valuation)
                  }}
                >
                  Delete
                </Button>
              )}
              <Row>
                <DialogClose>Cancel</DialogClose>
                <Button
                  type="submit"
                  data-variant="solid"
                  disabled={saving}
                  focusableWhenDisabled
                >
                  {valuation === null ? "Add valuation" : "Save changes"}
                </Button>
              </Row>
            </Row>
          </Stack>
        </form>
      </DialogContent>
    </Dialog>
  )
}
