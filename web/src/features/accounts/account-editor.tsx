import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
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

import type { AccountIdentifierKind, UpdateAccount } from "@/api"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import { EntityPicker, Stack, type PickerOption } from "@/components/primitives"
import { ErrorState, LoadingState } from "@/components/states"
import type { PropertiesView } from "@/features/properties/api"
import { propertiesQueryOptions } from "@/features/properties/api"
import { ShareField } from "@/features/properties/share-field"
import { firstInvalidControl } from "@/features/transactions/editor/focus"
import { mergeFieldErrors } from "@/features/transactions/editor/validation"
import { ACCOUNT_CLASS_LABELS, accountClassRank } from "@/lib/domain/accounts"
import type { AccountId, UserId } from "@/lib/query"

import { AccountDeleteDialog } from "./account-delete-dialog"
import type { AccountFieldErrors, AccountFormState } from "./account-form"
import {
  accountFormFromDetail,
  accountServerErrors,
  emptyAccountForm,
  identifierKey,
  validateAccountForm,
} from "./account-form"
import {
  accountCreatedToast,
  accountDeactivatedToast,
  accountUpdatedToast,
  accountUpdateUndoneToast,
} from "./account-toasts"
import {
  accountQueryOptions,
  useAccountLiquidityTypes,
  useAccountTypes,
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from "./api"
import { DEACTIVATE_ACCOUNT, EDIT_ACCOUNT, NEW_ACCOUNT } from "./copy"
import { IdentifiersEditor } from "./identifiers-editor"

export interface AccountPrefill {
  readonly name: string
  readonly identifier?: {
    readonly kind: AccountIdentifierKind
    readonly value: string
  }
}

export type AccountEditorMode =
  | { readonly kind: "create"; readonly prefill?: AccountPrefill }
  | { readonly kind: "edit"; readonly accountId: AccountId }

export interface CreatedAccount {
  readonly accountId: AccountId
  readonly name: string
  readonly accountTypeId: number
}

interface FormHandle {
  submit: () => Promise<void>
}

interface PropertyLock {
  readonly name: boolean
  readonly typeReason: string | null
}

const FORM_ID = "account-editor-form"

function propertyLock(
  properties: PropertiesView | undefined,
  accountId: AccountId | null
): PropertyLock | null {
  if (properties === undefined || accountId === null) return null
  if (properties.byAccountId.has(accountId)) {
    return { name: true, typeReason: null }
  }
  const property = properties.byLoanAccountId.get(accountId)
  return property === undefined
    ? null
    : {
        name: false,
        typeReason: `Unlink this loan from ${property.name} to change its type.`,
      }
}

function invalidIf(messages: readonly string[] | undefined) {
  return messages === undefined || messages.length === 0 ? undefined : true
}

function Messages({ messages }: { messages: readonly string[] | undefined }) {
  return (messages ?? []).map((message) => (
    <FieldError key={message} match>
      {message}
    </FieldError>
  ))
}

function AccountEditorForm({
  ref,
  nameRef,
  initial,
  typeOptions,
  liquidityOptions,
  lock,
  serverErrors,
  formErrors,
  onDirty,
  onSubmit,
}: {
  ref: Ref<FormHandle>
  nameRef: Ref<HTMLInputElement>
  initial: AccountFormState
  typeOptions: readonly PickerOption[]
  liquidityOptions: readonly { value: string; label: string }[]
  lock: PropertyLock | null
  serverErrors: AccountFieldErrors
  formErrors: readonly string[]
  onDirty: () => void
  onSubmit: (payload: UpdateAccount) => Promise<void>
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [form, setForm] = useState(initial)
  const [submitted, setSubmitted] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const validation = validateAccountForm(form)
  const errors = mergeFieldErrors(
    submitted ? validation.fieldErrors : {},
    serverErrors
  )

  useEffect(() => {
    if (attempt > 0) firstInvalidControl(formRef.current)?.focus()
  }, [attempt])

  useImperativeHandle(ref, () => ({
    submit: async () => {
      setSubmitted(true)
      if (validation.payload === null) {
        setAttempt((previous) => previous + 1)
        return
      }
      await onSubmit(validation.payload)
      setAttempt((previous) => previous + 1)
    },
  }))

  function patch(next: Partial<AccountFormState>) {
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
      {formErrors.length === 0 ? null : (
        <p role="alert">{formErrors.join(" ")}</p>
      )}

      <Field invalid={invalidIf(errors.name)} disabled={lock?.name === true}>
        <FieldLabel>Name</FieldLabel>
        <Input
          ref={nameRef}
          value={form.name}
          autoComplete="off"
          onValueChange={(name) => {
            patch({ name })
          }}
        />
        {lock?.name === true ? (
          <FieldDescription>
            Rename this account from its property page.
          </FieldDescription>
        ) : null}
        <Messages messages={errors.name} />
      </Field>

      <Field invalid={invalidIf(errors.account_type)}>
        <FieldLabel>Account type</FieldLabel>
        <EntityPicker
          value={
            form.accountTypeId === null ? null : String(form.accountTypeId)
          }
          placeholder="Search account types"
          invalid={errors.account_type !== undefined}
          disabled={lock !== null}
          options={typeOptions}
          onValueChange={(next) => {
            patch({ accountTypeId: next === null ? null : Number(next) })
          }}
        />
        {lock === null || lock.typeReason === null ? null : (
          <FieldDescription>{lock.typeReason}</FieldDescription>
        )}
        <Messages messages={errors.account_type} />
      </Field>

      {liquidityOptions.length > 1 ? (
        <Field invalid={invalidIf(errors.liquidity_type)}>
          <FieldLabel>Liquidity</FieldLabel>
          <Select
            items={[...liquidityOptions]}
            value={
              form.liquidityTypeId === null
                ? null
                : String(form.liquidityTypeId)
            }
            onValueChange={(next) => {
              patch({ liquidityTypeId: next === null ? null : Number(next) })
            }}
          >
            <SelectTrigger>
              <SelectValue />
              <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
            </SelectTrigger>
            <SelectContent>
              {liquidityOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                  <SelectItemIndicator>
                    <CheckIcon className="pointer-events-none" />
                  </SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Messages messages={errors.liquidity_type} />
        </Field>
      ) : null}

      <ShareField
        value={form.sharePercent}
        error={errors.ownership_share?.join(" ")}
        onChange={(sharePercent) => {
          patch({ sharePercent })
        }}
      />

      <IdentifiersEditor
        identifiers={form.identifiers}
        errors={errors}
        onChange={(identifiers) => {
          patch({ identifiers })
        }}
      />
    </Stack>
  )
}

export function AccountEditor({
  userId,
  mode,
  open,
  onOpenChange,
  onDeleted,
  onCreated,
}: {
  userId: UserId
  mode: AccountEditorMode
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: (accountId: AccountId) => void
  onCreated?: (account: CreatedAccount) => void
}) {
  const isEdit = mode.kind === "edit"
  const accountId = mode.kind === "edit" ? mode.accountId : null
  const formHandle = useRef<FormHandle>(null)
  const nameInput = useRef<HTMLInputElement>(null)

  const types = useAccountTypes()
  const liquidityTypes = useAccountLiquidityTypes()
  const detail = useQuery({
    ...accountQueryOptions({ userId, accountId: accountId ?? "" }),
    enabled: open && accountId !== null,
  })
  const properties = useQuery({
    ...propertiesQueryOptions(userId),
    enabled: open && accountId !== null,
  })

  const create = useCreateAccount(userId, { suppressGlobalError: true })
  const update = useUpdateAccount(userId, accountId, {
    suppressGlobalError: true,
  })
  const undoUpdate = useUpdateAccount(userId, accountId)
  const remove = useDeleteAccount(userId)

  const [serverErrors, setServerErrors] = useState<AccountFieldErrors>({})
  const [formErrors, setFormErrors] = useState<readonly string[]>([])
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const loadedDetail = accountId === null ? null : (detail.data ?? null)

  const typeOptions = useMemo(
    (): PickerOption[] =>
      [...(types.data ?? [])]
        .sort((a, b) => {
          const byClass =
            accountClassRank(a.accountClass) - accountClassRank(b.accountClass)
          return byClass === 0 ? a.name.localeCompare(b.name) : byClass
        })
        .map((option) => ({
          value: String(option.id),
          label: option.name,
          group: ACCOUNT_CLASS_LABELS[option.accountClass],
        })),
    [types.data]
  )

  const liquidityOptions = useMemo(
    () =>
      (liquidityTypes.data ?? []).map((entry) => ({
        value: String(entry.id),
        label: entry.name,
      })),
    [liquidityTypes.data]
  )

  const referencesReady =
    types.data !== undefined && liquidityTypes.data !== undefined
  const initial: AccountFormState | null = !referencesReady
    ? null
    : isEdit
      ? loadedDetail === null || properties.isPending
        ? null
        : accountFormFromDetail(loadedDetail)
      : emptyAccountForm({
          accountTypeId: types.data[0]?.id ?? null,
          liquidityTypeId: liquidityTypes.data[0]?.id ?? null,
          ...(mode.kind === "create" && mode.prefill !== undefined
            ? {
                name: mode.prefill.name,
                identifiers:
                  mode.prefill.identifier === undefined
                    ? []
                    : [{ key: identifierKey(), ...mode.prefill.identifier }],
              }
            : {}),
        })

  const formReady = initial !== null

  // The sheet places its first focus before a first-time load has rendered the form.
  useEffect(() => {
    if (open && formReady) nameInput.current?.focus()
  }, [open, formReady])

  const referenceFailed =
    types.isError ||
    liquidityTypes.isError ||
    (isEdit && (detail.isError || properties.isError))
  const pending = create.isPending || update.isPending

  function close() {
    setServerErrors({})
    setFormErrors([])
    onOpenChange(false)
  }

  async function submit(body: UpdateAccount) {
    try {
      if (isEdit) {
        const previous: UpdateAccount | null =
          loadedDetail === null
            ? null
            : {
                name: loadedDetail.name,
                account_type: loadedDetail.accountTypeId,
                liquidity_type: loadedDetail.liquidityTypeId,
                ownership_share: loadedDetail.ownershipShare,
                identifiers: loadedDetail.identifiers,
              }
        await update.mutateAsync({ body })
        accountUpdatedToast({
          name: body.name,
          onUndo: () => {
            if (previous === null) return
            undoUpdate.mutate(
              { body: previous },
              {
                onSuccess: () => {
                  accountUpdateUndoneToast(previous.name)
                },
              }
            )
          },
        })
        close()
        return
      }

      const createdId = await create.mutateAsync({ body })
      accountCreatedToast({
        name: body.name,
        ...(onCreated === undefined
          ? {
              onUndo: () => {
                remove.mutate(
                  { accountId: createdId },
                  {
                    onSuccess: () => {
                      accountDeactivatedToast(body.name)
                    },
                  }
                )
              },
            }
          : {}),
      })
      onCreated?.({
        accountId: createdId,
        name: body.name,
        accountTypeId: body.account_type,
      })
      close()
    } catch (error) {
      const mapped = accountServerErrors(error, body.name)
      setServerErrors(mapped.fieldErrors)
      setFormErrors(mapped.formErrors)
    }
  }

  return (
    <>
      <AdaptiveSheet
        open={open}
        onOpenChange={(next) => {
          if (next) onOpenChange(true)
          else close()
        }}
        title={isEdit ? EDIT_ACCOUNT : NEW_ACCOUNT}
        initialFocus={() => nameInput.current}
        footer={
          referenceFailed ? null : (
            <>
              {isEdit ? (
                <Button
                  disabled={loadedDetail === null || pending}
                  onClick={() => {
                    setConfirmingDelete(true)
                  }}
                >
                  {DEACTIVATE_ACCOUNT}
                </Button>
              ) : null}
              <Button disabled={pending} onClick={close}>
                Cancel
              </Button>
              <Button
                type="submit"
                form={FORM_ID}
                data-variant="solid"
                disabled={initial === null}
                onClick={(event) => {
                  event.preventDefault()
                  return formHandle.current?.submit()
                }}
              >
                {isEdit ? "Save changes" : NEW_ACCOUNT}
              </Button>
            </>
          )
        }
      >
        {referenceFailed ? (
          <ErrorState
            headline="Account types could not be loaded."
            actions={[
              {
                label: "Try again",
                kind: "primary",
                onClick: () => {
                  void types.refetch()
                  void liquidityTypes.refetch()
                  if (isEdit) {
                    void detail.refetch()
                    void properties.refetch()
                  }
                },
              },
            ]}
          />
        ) : initial === null ? (
          <LoadingState label="Loading account form" />
        ) : (
          <AccountEditorForm
            key={`${mode.kind}:${accountId ?? "new"}`}
            ref={formHandle}
            nameRef={nameInput}
            initial={initial}
            typeOptions={typeOptions}
            liquidityOptions={liquidityOptions}
            lock={propertyLock(properties.data, accountId)}
            serverErrors={serverErrors}
            formErrors={formErrors}
            onDirty={() => {
              setServerErrors((previous) =>
                Object.keys(previous).length === 0 ? previous : {}
              )
              setFormErrors((previous) =>
                previous.length === 0 ? previous : []
              )
            }}
            onSubmit={submit}
          />
        )}
      </AdaptiveSheet>

      <AccountDeleteDialog
        userId={userId}
        account={
          accountId === null || loadedDetail === null
            ? null
            : { accountId, name: loadedDetail.name }
        }
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        onDeleted={(deletedId) => {
          close()
          onDeleted?.(deletedId)
        }}
      />
    </>
  )
}
