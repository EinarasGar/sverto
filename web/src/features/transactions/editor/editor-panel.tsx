import type { KeyboardEvent, ReactNode } from "react"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { flushSync } from "react-dom"
import { Button } from "@ui-sdk/react/button"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Label } from "@ui-sdk/react/label"
import { CheckIcon } from "lucide-react"

import type { RequiredIdentifiableTransaction } from "@/api"
import type { AssetRef } from "@/lib/domain/refs"
import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type { UserId } from "@/lib/query"
import { ErrorStateFor } from "@/components/layout/error-states"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { ConfirmDialog, Stack } from "@/components/primitives"
import { LoadingState } from "@/components/states"

import {
  resolveAsset,
  useDeleteTransaction,
  useTransactionDetail,
} from "../api"
import { useCreateTransaction, useUpdateTransaction } from "./api/mutations"
import { useAmountSuggestion, withSuggestion } from "./amount-suggestion"
import { buildUpdatePayload } from "./candidate"
import {
  CANCEL,
  DISCARD_BODY,
  DISCARD_CONFIRM,
  DISCARD_TITLE,
  EDIT_TRANSACTION,
  KEEP_OPEN,
  LOADING_TRANSACTION,
  NEW_TRANSACTION,
  SAVE_CREATE,
  SAVE_EDIT,
  SAVE_SHORTCUTS,
} from "./copy"
import { parseEditorDate } from "./date-input"
import type { EditorDraft } from "./draft"
import {
  clearedForNext,
  draftFromTransaction,
  emptyDraft,
  withType,
} from "./draft"
import { EditorFormWithReferences, FocusFirstControl } from "./editor-parts"
import type { EditorMode } from "./editor-mode"
import { firstControl, firstInvalidControl } from "./focus"
import { readLastAccount, rememberLastAccount } from "./last-account"
import { editorTypeView, fittedToType } from "./layout"
import { createdToast, undoneCreateToast, updatedToast } from "./toasts"
import {
  mergeFieldErrors,
  partitionErrors,
  renderedFieldPaths,
  serverErrors,
  validateDraft,
} from "./validation"

// Most entries are a purchase, so a new transaction opens as one.
const STARTING_TYPE: TransactionTypeTag = "regular"

function seededDraft(mode: EditorMode, now: Date): EditorDraft {
  const date =
    parseEditorDate("today", now).date ?? Math.floor(now.getTime() / 1000)
  return emptyDraft({
    date,
    type: mode.kind === "create" ? (mode.type ?? STARTING_TYPE) : STARTING_TYPE,
  })
}

function unique(messages: readonly string[]): string[] {
  return [...new Set(messages)]
}

function isSaveKey(event: KeyboardEvent<HTMLFormElement>): boolean {
  if (event.key !== "Enter" || event.defaultPrevented) return false
  if (event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) {
    return false
  }
  const target = event.target
  return (
    target instanceof HTMLInputElement &&
    target.getAttribute("role") !== "combobox"
  )
}

// Saving waits a tick so a value the key just committed (a typed date) is rendered first.
export function useSaveKeys(
  open: boolean,
  requestSave: () => void
): (event: KeyboardEvent<HTMLFormElement>) => void {
  const latest = useRef(requestSave)
  useLayoutEffect(() => {
    latest.current = requestSave
  })
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== "Enter") return
      event.preventDefault()
      setTimeout(() => {
        latest.current()
      }, 0)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (event) => {
    if (!isSaveKey(event)) return
    event.preventDefault()
    setTimeout(() => {
      latest.current()
    }, 0)
  }
}

export interface TransactionEditorProps {
  userId: UserId
  mode: EditorMode
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (mode: EditorMode) => void
  resetKey?: string
}

export interface EditorPanelParts {
  readonly title: ReactNode
  readonly headerActions: ReactNode
  readonly footer: ReactNode
  readonly body: ReactNode
  readonly requestClose: () => void
  readonly initialFocus: () => HTMLElement | null
}

export function useEditorPanel({
  userId,
  mode,
  open,
  onOpenChange,
  onSaved,
  resetKey,
}: TransactionEditorProps): EditorPanelParts {
  const [draft, setDraftState] = useState<EditorDraft>(() =>
    seededDraft(mode, new Date())
  )
  const [dirty, setDirty] = useState(false)
  const [keepOpen, setKeepOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const [knownAssets, setKnownAssets] = useState<readonly AssetRef[]>([])
  const [rejections, setRejections] = useState(0)
  const [pending, setPending] = useState(false)
  const [instance, setInstance] = useState(resetKey)
  const [staleServerError, setStaleServerError] = useState(false)
  const seededFor = useRef<string | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const saveRef = useRef<HTMLButtonElement | null>(null)

  const isEdit = mode.kind === "edit"
  const detail = useTransactionDetail({
    userId,
    transactionId: isEdit ? mode.transactionId : "",
    enabled: open && isEdit,
  })

  const createTransaction = useCreateTransaction(userId)
  const updateTransaction = useUpdateTransaction(userId)
  const removeCreated = useDeleteTransaction(userId)

  if (resetKey !== instance) {
    setInstance(resetKey)
    setStaleServerError(true)
    setDraftState(seededDraft(mode, new Date()))
    setDirty(false)
    setKeepOpen(false)
    setSubmitted(false)
    setDiscarding(false)
    setRejections(0)
    setKnownAssets([])
  }

  const setDraft = useCallback((next: EditorDraft) => {
    setDirty(true)
    setDraftState(next)
  }, [])

  const updateDraft = useCallback(
    (update: (current: EditorDraft) => EditorDraft) => {
      setDraftState(update)
    },
    []
  )

  useEffect(() => {
    if (!open || !isEdit) return
    const loaded = detail.detail
    const raw = loaded?.raw.transaction
    if (loaded === undefined || raw === undefined) return
    const key = `${String(resetKey)}:${mode.transactionId}`
    if (seededFor.current === key) return
    seededFor.current = key
    const transaction = {
      ...raw,
      transaction_id: mode.transactionId,
    } as RequiredIdentifiableTransaction
    setDraftState(draftFromTransaction(transaction))
    setKnownAssets([...loaded.lookup.assets.values()])
    setDirty(false)
  }, [open, isEdit, detail.detail, mode, resetKey])

  const view = useMemo(
    () => (draft.type === null ? null : editorTypeView(draft.type)),
    [draft.type]
  )

  // An amount left to its suggestion is saved as suggested.
  const suggestion = useAmountSuggestion(view, draft)
  const priced = useMemo(
    () => withSuggestion(draft, suggestion),
    [draft, suggestion]
  )

  const validation = useMemo(
    () => (view === null ? null : validateDraft(view, priced)),
    [view, priced]
  )

  const mutation = isEdit ? updateTransaction : createTransaction

  // The mutation outlives an open, so a rejection of the previous transaction would
  // otherwise greet the next one.
  const server = useMemo(
    () => serverErrors(staleServerError ? null : mutation.error),
    [staleServerError, mutation.error]
  )

  const rendered = useMemo(
    () => (view === null ? [] : renderedFieldPaths(view, draft.fees.length)),
    [view, draft.fees.length]
  )

  const { errors, formErrors } = useMemo(() => {
    const client = partitionErrors(
      submitted ? (validation?.fieldErrors ?? {}) : {},
      rendered
    )
    const fromServer = partitionErrors(server.fieldErrors, rendered)
    return {
      errors: mergeFieldErrors(client.fieldErrors, fromServer.fieldErrors),
      formErrors: unique([
        ...server.formErrors,
        ...fromServer.messages,
        ...client.messages,
      ]),
    }
  }, [submitted, validation, server, rendered])

  const lookupAsset = useCallback(
    (assetId: number | null): AssetRef | null => {
      if (assetId === null) return null
      const known = knownAssets.find((asset) => asset.assetId === assetId)
      if (known !== undefined) return known
      if (detail.detail !== undefined) {
        return resolveAsset(detail.detail.lookup, assetId)
      }
      return null
    },
    [knownAssets, detail.detail]
  )

  const closeSheet = () => {
    seededFor.current = null
    setSubmitted(false)
    setDiscarding(false)
    onOpenChange(false)
  }

  const requestClose = () => {
    if (dirty) {
      setDiscarding(true)
      return
    }
    closeSheet()
  }

  const rejected = () => {
    setRejections((count) => count + 1)
  }

  const submit = (): Promise<void> | undefined => {
    setSubmitted(true)
    setStaleServerError(false)
    const nativeOk = formRef.current?.reportValidity() ?? true
    const value = validation?.value ?? null
    if (view === null || value === null || !nativeOk) {
      rejected()
      return undefined
    }

    setPending(true)

    if (isEdit) {
      return updateTransaction
        .mutateAsync({
          transactionId: mode.transactionId,
          transaction: buildUpdatePayload(view.type, priced),
        })
        .then(() => {
          updatedToast()
          onSaved?.(mode)
          closeSheet()
        }, rejected)
        .finally(() => {
          setPending(false)
        })
    }

    return createTransaction
      .mutateAsync({ transaction: value })
      .then((response) => {
        const createdId = response.transaction.transaction_id
        createdToast({
          onUndo: () => {
            removeCreated.mutate(
              { transactionId: createdId },
              { onSuccess: undoneCreateToast }
            )
          },
        })
        const [first] = view.slots
        const usedAccount =
          first === undefined ? null : draft.slots[first.key].accountId
        if (usedAccount !== null) {
          rememberLastAccount(userId, view.type, usedAccount)
        }
        onSaved?.(mode)
        if (!keepOpen) {
          closeSheet()
          return
        }
        flushSync(() => {
          setDraftState(clearedForNext(draft))
          setSubmitted(false)
          setDirty(false)
        })
        firstControl(formRef.current)?.focus()
      }, rejected)
      .finally(() => {
        setPending(false)
      })
  }

  // A type change keeps what was typed, so going there and back loses nothing. A form
  // nobody has typed in starts over instead, so its starting account lands on the side
  // the new type shows first rather than on whichever entry the old type had filled.
  const changeType = (
    type: TransactionTypeTag,
    isCurrency: (assetId: number) => boolean
  ) => {
    if (type === draft.type) return
    setSubmitted(false)
    setStaleServerError(true)
    if (!isEdit && !dirty) {
      setDraftState(
        draft.date === null
          ? { ...seededDraft(mode, new Date()), type }
          : emptyDraft({ date: draft.date, type })
      )
      return
    }
    setDraftState((previous) =>
      fittedToType(editorTypeView(type), withType(previous, type), isCurrency)
    )
    if (isEdit) setDirty(true)
  }

  const startingAccountId = useMemo(
    () =>
      isEdit || dirty || !open || draft.type === null
        ? null
        : readLastAccount(userId, draft.type),
    [isEdit, dirty, open, userId, draft.type]
  )

  const requestSave = () => {
    if (view === null || discarding || pending) return
    saveRef.current?.click()
  }

  const onFormKeyDown = useSaveKeys(open, requestSave)

  useEffect(() => {
    if (rejections === 0) return
    const target = firstInvalidControl(formRef.current)
    if (target === null) return
    target.focus()
    target.scrollIntoView({ block: "center" })
  }, [rejections])

  const loadingEdit = isEdit && detail.detail === undefined

  return {
    title: isEdit ? EDIT_TRANSACTION : NEW_TRANSACTION,
    requestClose,
    initialFocus: () => firstControl(formRef.current),
    headerActions: null,
    footer:
      view !== null && !loadingEdit ? (
        <>
          {isEdit ? null : (
            <Label>
              <Checkbox
                checked={keepOpen}
                onCheckedChange={(checked) => {
                  setKeepOpen(checked === true)
                }}
              >
                <CheckboxIndicator>
                  <CheckIcon />
                </CheckboxIndicator>
              </Checkbox>
              {KEEP_OPEN}
            </Label>
          )}
          <Button
            ref={saveRef}
            data-variant="solid"
            aria-keyshortcuts={SAVE_SHORTCUTS}
            onClick={submit}
          >
            {isEdit ? SAVE_EDIT : SAVE_CREATE}
          </Button>
          <Button onClick={requestClose}>{CANCEL}</Button>
        </>
      ) : null,
    body: (
      <>
        {loadingEdit ? (
          detail.isError ? (
            <ErrorStateFor error={detail.error} onRetry={detail.refetch} />
          ) : (
            <LoadingState label={LOADING_TRANSACTION} />
          )
        ) : view === null ? null : (
          <form
            ref={formRef}
            data-slot="editor-form"
            onSubmit={(event) => {
              event.preventDefault()
            }}
            onKeyDown={onFormKeyDown}
          >
            <Stack>
              {formErrors.length === 0 ? null : (
                <p role="alert" data-slot="field-error">
                  {formErrors.join(" ")}
                </p>
              )}
              <PanelBoundary
                pending={<LoadingState label={LOADING_TRANSACTION} />}
              >
                <FocusFirstControl key={view.type} scope={formRef} />
                <EditorFormWithReferences
                  userId={userId}
                  isNew={!isEdit}
                  view={view}
                  draft={draft}
                  onDraft={setDraft}
                  onDraftUpdate={updateDraft}
                  suggestion={suggestion}
                  onType={changeType}
                  startingAccountId={startingAccountId}
                  onStart={setDraftState}
                  errors={errors}
                  knownAssets={knownAssets}
                  lookupAsset={lookupAsset}
                  onAssetResolved={(asset) => {
                    setKnownAssets((previous) =>
                      previous.some((known) => known.assetId === asset.assetId)
                        ? previous
                        : [...previous, asset]
                    )
                  }}
                />
              </PanelBoundary>
            </Stack>
          </form>
        )}
        <ConfirmDialog
          open={discarding}
          onOpenChange={setDiscarding}
          title={DISCARD_TITLE}
          description={DISCARD_BODY}
          confirmLabel={DISCARD_CONFIRM}
          onConfirm={closeSheet}
        />
      </>
    ),
  }
}
