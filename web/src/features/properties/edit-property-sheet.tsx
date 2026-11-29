import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { isSameDay } from "date-fns"

import { useUserId } from "@/auth"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import { Stack } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import {
  formatSharePercent,
  NAME_REQUIRED,
  parseSharePercent,
  sharePercentToFraction,
} from "@/features/accounts/account-form"
import { isoDay } from "@/features/transactions/editor/date-input"
import { DateField } from "@/features/transactions/editor/fields"
import { firstInvalidControl } from "@/features/transactions/editor/focus"
import { normalizeError } from "@/lib/errors"

import type { Property } from "./api"
import {
  propertyPurchaseQueryOptions,
  useSetPropertyPurchaseDate,
  useUpdateProperty,
} from "./api"
import type { PropertyFieldErrors } from "./property-form"
import {
  DATE_REQUIRED,
  isoDayToSeconds,
  propertyServerErrors,
} from "./property-form"
import { ShareField } from "./share-field"

const FORM_ID = "property-edit-form"

interface FormHandle {
  submit: () => Promise<void>
}

function EditPropertyForm({
  ref,
  nameRef,
  property,
  purchaseDate,
  onSaved,
}: {
  ref: Ref<FormHandle>
  nameRef: Ref<HTMLInputElement>
  property: Property
  purchaseDate: number | null
  onSaved: () => void
}) {
  const userId = useUserId()
  const update = useUpdateProperty(userId, { suppressGlobalError: true })
  const setPurchaseDate = useSetPropertyPurchaseDate(userId, {
    suppressGlobalError: true,
  })
  const [name, setName] = useState(property.name)
  const [sharePercent, setSharePercent] = useState(
    formatSharePercent(property.ownershipShare)
  )
  const [boughtOnEdit, setBoughtOnEdit] = useState<string | null>(null)
  const [errors, setErrors] = useState<PropertyFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  const boughtOn =
    boughtOnEdit ??
    (purchaseDate === null ? "" : isoDay(new Date(purchaseDate * 1000)))

  useEffect(() => {
    if (attempt > 0) firstInvalidControl(formRef.current)?.focus()
  }, [attempt])

  async function submit() {
    const trimmed = name.trim()
    const share = parseSharePercent(sharePercent)
    const boughtOnSeconds = isoDayToSeconds(boughtOn)
    const boughtOnMissing = purchaseDate !== null && boughtOnSeconds === null
    setErrors({
      ...(trimmed === "" ? { name: NAME_REQUIRED } : {}),
      ...(share.error === null ? {} : { ownership_share: share.error }),
      ...(boughtOnMissing ? { bought_on: DATE_REQUIRED } : {}),
    })
    setFormError(null)
    if (trimmed === "" || share.percent === null || boughtOnMissing) {
      setAttempt((previous) => previous + 1)
      return
    }

    const movedTo =
      purchaseDate !== null &&
      boughtOnSeconds !== null &&
      !isSameDay(boughtOnSeconds * 1000, purchaseDate * 1000)
        ? boughtOnSeconds
        : null

    try {
      await update.mutateAsync({
        propertyId: property.propertyId,
        body: {
          name: trimmed,
          ownership_share: sharePercentToFraction(share.percent),
        },
      })
    } catch (error) {
      const mapped = propertyServerErrors(error, trimmed)
      setErrors(mapped.fieldErrors)
      setFormError(mapped.formError)
      setAttempt((previous) => previous + 1)
      return
    }

    if (movedTo !== null) {
      try {
        await setPurchaseDate.mutateAsync({
          accountId: property.accountId,
          assetId: property.assetId,
          currencyAssetId: property.currencyAssetId,
          date: movedTo,
        })
      } catch (error) {
        setFormError(
          `The name and share were saved, but the purchase date was not. ${normalizeError(error).message}`
        )
        return
      }
    }

    onSaved()
    toast.add({ type: "success", title: `${trimmed} saved` })
  }

  useImperativeHandle(ref, () => ({ submit }))

  return (
    <Stack
      gap={4}
      render={
        <form
          ref={formRef}
          id={FORM_ID}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
          }}
        />
      }
    >
      {formError === null ? null : <p role="alert">{formError}</p>}
      <Field invalid={errors.name === undefined ? undefined : true}>
        <FieldLabel>Name</FieldLabel>
        <Input
          ref={nameRef}
          value={name}
          autoComplete="off"
          onValueChange={setName}
        />
        {errors.name === undefined ? null : (
          <FieldError match>{errors.name}</FieldError>
        )}
      </Field>
      <ShareField
        value={sharePercent}
        error={errors.ownership_share}
        onChange={setSharePercent}
      />
      {purchaseDate === null ? null : (
        <DateField
          label="Bought on"
          value={boughtOn}
          max={isoDay(new Date())}
          required
          {...(errors.bought_on === undefined
            ? {}
            : { error: errors.bought_on })}
          onValueChange={setBoughtOnEdit}
        />
      )}
    </Stack>
  )
}

export function EditPropertySheet({
  property,
  open,
  onOpenChange,
}: {
  property: Property
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const formHandle = useRef<FormHandle>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const purchase = useQuery({
    ...propertyPurchaseQueryOptions(userId, property),
    enabled: open,
  })
  const [opened, setOpened] = useState(open)
  const [session, setSession] = useState(0)
  if (opened !== open) {
    setOpened(open)
    if (open) setSession((previous) => previous + 1)
  }

  return (
    <AdaptiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Edit property"
      initialFocus={() => nameInput.current}
      footer={
        <>
          <Button
            onClick={() => {
              onOpenChange(false)
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            data-variant="solid"
            disabled={purchase.isPending}
            onClick={(event) => {
              event.preventDefault()
              return formHandle.current?.submit()
            }}
          >
            Save changes
          </Button>
        </>
      }
    >
      <EditPropertyForm
        key={session}
        ref={formHandle}
        nameRef={nameInput}
        property={property}
        purchaseDate={purchase.data?.date ?? null}
        onSaved={() => {
          onOpenChange(false)
        }}
      />
    </AdaptiveSheet>
  )
}
