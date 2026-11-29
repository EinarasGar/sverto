import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox"
import { CheckIcon } from "lucide-react"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Label } from "@ui-sdk/react/label"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"

import type { CreatePropertyRequest, PropertyKind } from "@/api"
import { useUserId } from "@/auth"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import type { PickerOption } from "@/components/primitives"
import { EntityPicker, Grid, Stack } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { LoadingState } from "@/components/states"
import type { AccountSummary } from "@/features/accounts/api"
import { accountsQueryOptions } from "@/features/accounts/api"
import { currencyAssetsQueryOptions } from "@/features/onboarding/currency-assets"
import { useRequiredBaseAssetId } from "@/features/portfolio/api"
import { isoDay } from "@/features/transactions/editor/date-input"
import { DateField } from "@/features/transactions/editor/fields"
import { firstInvalidControl } from "@/features/transactions/editor/focus"
import { MoneyField } from "@/features/transactions/editor/money-field"
import type { AssetRef } from "@/lib/domain/refs"
import { assetDisplayName, assetLabel } from "@/lib/domain/refs"

import { propertiesQueryOptions, useCreateProperty } from "./api"
import { linkableLoans } from "./loans"
import { ADD_PROPERTY, PROPERTY_KIND_LABELS } from "./presentation"
import type { PropertyFieldErrors, PropertyFormState } from "./property-form"
import {
  emptyPropertyForm,
  isBoughtBeforeToday,
  propertyServerErrors,
  validatePropertyForm,
} from "./property-form"
import { ShareField } from "./share-field"

const FORM_ID = "property-create-form"
const KINDS: readonly PropertyKind[] = ["real_estate", "vehicle"]

interface FormHandle {
  submit: () => Promise<void>
}

function currencyOption(asset: AssetRef): PickerOption {
  const label = assetLabel(asset)
  const name = assetDisplayName(asset)
  return {
    value: String(asset.assetId),
    label,
    ...(name === label ? {} : { subLabel: name, keywords: [name] }),
  }
}

function isPropertyKind(value: string | null): value is PropertyKind {
  return KINDS.some((kind) => kind === value)
}

function Message({ text }: { text: string | undefined }) {
  return text === undefined ? null : <FieldError match>{text}</FieldError>
}

function invalidIf(text: string | undefined) {
  return text === undefined ? undefined : true
}

function issues(text: string | undefined): readonly string[] {
  return text === undefined ? [] : [text]
}

function PropertyCreateForm({
  ref,
  nameRef,
  currencyOptions,
  loans,
  serverErrors,
  formError,
  onDirty,
  onSubmit,
}: {
  ref: Ref<FormHandle>
  nameRef: Ref<HTMLInputElement>
  currencyOptions: readonly PickerOption[]
  loans: readonly AccountSummary[]
  serverErrors: PropertyFieldErrors
  formError: string | null
  onDirty: () => void
  onSubmit: (body: CreatePropertyRequest) => Promise<void>
}) {
  const baseAssetId = useRequiredBaseAssetId()
  const formRef = useRef<HTMLFormElement>(null)
  const [form, setForm] = useState<PropertyFormState>(() =>
    emptyPropertyForm(baseAssetId, new Date())
  )
  const [submitted, setSubmitted] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const now = new Date()
  const validation = validatePropertyForm(form, now)
  const errors: PropertyFieldErrors = {
    ...(submitted ? validation.fieldErrors : {}),
    ...serverErrors,
  }

  useEffect(() => {
    if (attempt > 0) firstInvalidControl(formRef.current)?.focus()
  }, [attempt])

  useImperativeHandle(ref, () => ({
    submit: async () => {
      setSubmitted(true)
      if (validation.payload !== null) await onSubmit(validation.payload)
      setAttempt((previous) => previous + 1)
    },
  }))

  function patch(next: Partial<PropertyFormState>) {
    setForm((previous) => ({ ...previous, ...next }))
    onDirty()
  }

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

      <Field>
        <FieldLabel>Kind</FieldLabel>
        <SegmentedControl
          value={form.kind}
          onValueChange={(kind) => {
            if (isPropertyKind(kind)) patch({ kind })
          }}
        >
          <SegmentedControlIndicator />
          {KINDS.map((kind) => (
            <SegmentedControlItem key={kind} value={kind}>
              {PROPERTY_KIND_LABELS[kind]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Field>

      <Field invalid={invalidIf(errors.name)}>
        <FieldLabel>Name</FieldLabel>
        <Input
          ref={nameRef}
          value={form.name}
          autoComplete="off"
          onValueChange={(name) => {
            patch({ name })
          }}
        />
        <Message text={errors.name} />
      </Field>

      <Field invalid={invalidIf(errors.currency_asset_id)}>
        <FieldLabel>Currency</FieldLabel>
        <EntityPicker
          value={
            form.currencyAssetId === null ? null : String(form.currencyAssetId)
          }
          placeholder="Search currencies"
          invalid={errors.currency_asset_id !== undefined}
          options={currencyOptions}
          onValueChange={(next) => {
            patch({ currencyAssetId: next === null ? null : Number(next) })
          }}
        />
        <Message text={errors.currency_asset_id} />
      </Field>

      <Grid gap={4}>
        <DateField
          label="Bought on"
          value={form.boughtOn}
          max={isoDay(now)}
          required
          {...(errors["purchase.date"] === undefined
            ? {}
            : { error: errors["purchase.date"] })}
          onValueChange={(boughtOn) => {
            patch({ boughtOn })
          }}
        />
        <MoneyField
          label="Price paid"
          value={form.price}
          errors={issues(errors["purchase.price"] ?? errors.purchase)}
          onChange={(price) => {
            patch({ price })
          }}
        />
      </Grid>

      {isBoughtBeforeToday(form.boughtOn, now) ? (
        <MoneyField
          label="Value today"
          value={form.value}
          errors={issues(errors.value)}
          onChange={(value) => {
            patch({ value })
          }}
        />
      ) : null}

      <ShareField
        value={form.sharePercent}
        error={errors.ownership_share}
        description="Enter the price and value for the whole property, not your share."
        onChange={(sharePercent) => {
          patch({ sharePercent })
        }}
      />

      {loans.length === 0 ? null : (
        <FieldSet>
          <FieldLegend>Link loans</FieldLegend>
          <CheckboxGroup
            value={[...form.loanAccountIds]}
            onValueChange={(loanAccountIds) => {
              patch({ loanAccountIds })
            }}
          >
            <Stack gap={2}>
              {loans.map((loan) => (
                <Label key={loan.accountId}>
                  <Checkbox value={loan.accountId}>
                    <CheckboxIndicator>
                      <CheckIcon />
                    </CheckboxIndicator>
                  </Checkbox>
                  {loan.accountTypeName === null
                    ? loan.name
                    : `${loan.name}, ${loan.accountTypeName}`}
                </Label>
              ))}
            </Stack>
          </CheckboxGroup>
        </FieldSet>
      )}
    </Stack>
  )
}

export function PropertyCreateSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const navigate = useNavigate()
  const create = useCreateProperty(userId, { suppressGlobalError: true })
  const formHandle = useRef<FormHandle>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const currencies = useQuery({
    ...currencyAssetsQueryOptions(),
    enabled: open,
  })
  const accounts = useQuery({ ...accountsQueryOptions(userId), enabled: open })
  const properties = useQuery({
    ...propertiesQueryOptions(userId),
    enabled: open,
  })
  const [serverErrors, setServerErrors] = useState<PropertyFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const currencyOptions = useMemo(
    () => (currencies.data ?? []).map(currencyOption),
    [currencies.data]
  )
  const loans = useMemo(
    () =>
      accounts.data === undefined || properties.data === undefined
        ? []
        : linkableLoans(accounts.data, properties.data),
    [accounts.data, properties.data]
  )
  const ready =
    currencies.data !== undefined &&
    accounts.data !== undefined &&
    properties.data !== undefined

  // The sheet places its first focus before a first-time load has rendered the form.
  useEffect(() => {
    if (open && ready) nameInput.current?.focus()
  }, [open, ready])

  function close() {
    setServerErrors({})
    setFormError(null)
    onOpenChange(false)
  }

  async function submit(body: CreatePropertyRequest) {
    try {
      const propertyId = await create.mutateAsync({ body })
      toast.add({
        type: "success",
        title: `${body.name} added`,
        actionProps: {
          children: "View property",
          onClick: () => {
            void navigate({
              to: "/properties/$propertyId",
              params: { propertyId },
            })
          },
        },
      })
      close()
    } catch (error) {
      const mapped = propertyServerErrors(error, body.name)
      setServerErrors(mapped.fieldErrors)
      setFormError(mapped.formError)
    }
  }

  return (
    <AdaptiveSheet
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true)
        else close()
      }}
      title={ADD_PROPERTY}
      initialFocus={() => nameInput.current}
      footer={
        <>
          <Button disabled={create.isPending} onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            data-variant="solid"
            disabled={!ready}
            onClick={(event) => {
              event.preventDefault()
              return formHandle.current?.submit()
            }}
          >
            {ADD_PROPERTY}
          </Button>
        </>
      }
    >
      {ready ? (
        <PropertyCreateForm
          ref={formHandle}
          nameRef={nameInput}
          currencyOptions={currencyOptions}
          loans={loans}
          serverErrors={serverErrors}
          formError={formError}
          onDirty={() => {
            setServerErrors((previous) =>
              Object.keys(previous).length === 0 ? previous : {}
            )
            setFormError(null)
          }}
          onSubmit={submit}
        />
      ) : (
        <LoadingState label="Loading property form" />
      )}
    </AdaptiveSheet>
  )
}
