import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@ui-sdk/react/button"

import { getErrorMessage, normalizeError } from "@/lib/errors"
import type { UserId } from "@/lib/query"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { ConfirmDialog } from "@/components/primitives"
import { LoadingState } from "@/components/states"

import type { LedgerGroupRow } from "../api"
import { useApplyVisibility, useUpdateTransactionGroup } from "../api"

import {
  CANCEL,
  DISCARD_BODY,
  DISCARD_CONFIRM,
  DISCARD_TITLE,
  SAVE_SHORTCUTS,
} from "./copy"
import { dateFieldValue } from "./date-input"
import type { EditorPanelParts } from "./editor-panel"
import { useSaveKeys } from "./editor-panel"
import { DateField, TextField } from "./fields"
import { FocusFirstControl } from "./editor-parts"
import { firstControl, firstInvalidControl } from "./focus"
import {
  DATE_LABEL,
  DESCRIPTION_LABEL,
  GROUP_DESCRIPTION_MAX,
  GROUP_EDITOR_TITLE,
  SAVE_GROUP,
} from "./group-copy"
import type { GroupEditorDraft } from "./group-draft"
import {
  editedGroup,
  groupEditorDraft,
  groupEditorErrors,
  isGroupEditorDraftDirty,
  withGroupDate,
} from "./group-draft"
import { GroupCategoryField } from "./group-parts"
import {
  groupUpdatedToast,
  groupUpdateUndoFailedToast,
  groupUpdateUndoneToast,
} from "./group-toasts"
import { serverErrors } from "./validation"

const LOADING_CATEGORIES = "Loading categories"

const FIELD_OF: Readonly<Record<string, "description" | "date" | "category">> =
  { description: "description", date: "date", category_id: "category" }

const EMPTY_DRAFT: GroupEditorDraft = {
  description: "",
  date: null,
  categoryId: null,
}

export interface GroupEditorProps {
  userId: UserId
  group: LedgerGroupRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (group: LedgerGroupRow) => void
}

export function useGroupEditorPanel({
  userId,
  group,
  open,
  onOpenChange,
  onSaved,
}: GroupEditorProps): EditorPanelParts {
  const formRef = useRef<HTMLFormElement | null>(null)
  const saveRef = useRef<HTMLButtonElement | null>(null)

  const seedKey = `${group?.groupId ?? "none"}:${String(open)}`
  const [instance, setInstance] = useState(seedKey)
  const [draft, setDraft] = useState<GroupEditorDraft>(() =>
    group === null ? EMPTY_DRAFT : groupEditorDraft(group)
  )
  const [submitted, setSubmitted] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const [rejections, setRejections] = useState(0)
  const [saving, setSaving] = useState(false)
  const [staleServerError, setStaleServerError] = useState(false)

  const update = useUpdateTransactionGroup(userId)
  const visibility = useApplyVisibility(userId)

  if (seedKey !== instance) {
    setInstance(seedKey)
    setDraft(group === null ? EMPTY_DRAFT : groupEditorDraft(group))
    setSubmitted(false)
    setDiscarding(false)
    setRejections(0)
    setStaleServerError(true)
  }

  const clientErrors = useMemo(() => groupEditorErrors(draft), [draft])
  const server = useMemo(
    () => serverErrors(staleServerError ? null : update.error),
    [staleServerError, update.error]
  )

  const { shown, alert } = useMemo(() => {
    const fields: Partial<Record<"description" | "date" | "category", string>> =
      submitted ? { ...clientErrors } : {}
    const messages = [...server.formErrors]
    for (const [path, pathMessages] of Object.entries(server.fieldErrors)) {
      const field = FIELD_OF[path]
      if (field === undefined) messages.push(...pathMessages)
      else fields[field] ??= pathMessages.join(" ")
    }
    return { shown: fields, alert: [...new Set(messages)].join(" ") }
  }, [submitted, clientErrors, server])

  const dirty = group !== null && isGroupEditorDraftDirty(group, draft)

  const closeSheet = () => {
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

  const submit = (): Promise<void> | undefined => {
    setSubmitted(true)
    setStaleServerError(false)
    if (group === null) return undefined
    const nativeOk = formRef.current?.reportValidity() ?? true
    const next = editedGroup(group, draft)
    if (next === null || !nativeOk) {
      setRejections((count) => count + 1)
      return undefined
    }

    setSaving(true)
    return update
      .mutateAsync({ group: next })
      .then(
        () => {
          // Saving an edit counts as reviewing it.
          visibility.applyIntent(group.children, "markReviewed")
          groupUpdatedToast({
            onUndo: () => {
              update.mutate(
                { group: group.raw },
                {
                  onSuccess: groupUpdateUndoneToast,
                  onError: (error) => {
                    groupUpdateUndoFailedToast(
                      getErrorMessage(normalizeError(error))
                    )
                  },
                }
              )
            },
          })
          onSaved?.(group)
          closeSheet()
        },
        () => {
          setRejections((count) => count + 1)
        }
      )
      .finally(() => {
        setSaving(false)
      })
  }

  const requestSave = () => {
    if (discarding || saving) return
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

  return {
    title: GROUP_EDITOR_TITLE,
    requestClose,
    initialFocus: () => firstControl(formRef.current),
    headerActions: null,
    footer: (
      <>
        <Button
          ref={saveRef}
          data-variant="solid"
          aria-keyshortcuts={SAVE_SHORTCUTS}
          disabled={group === null}
          onClick={submit}
        >
          {SAVE_GROUP}
        </Button>
        <Button onClick={requestClose}>{CANCEL}</Button>
      </>
    ),
    body: (
      <>
        <form
          ref={formRef}
          data-slot="group-editor-form"
          onSubmit={(event) => {
            event.preventDefault()
          }}
          onKeyDown={onFormKeyDown}
        >
          <FocusFirstControl scope={formRef} />
          <div data-slot="field-group">
            {alert === "" ? null : (
              <p role="alert" data-slot="field-error">
                {alert}
              </p>
            )}
            <TextField
              label={DESCRIPTION_LABEL}
              value={draft.description}
              maxLength={GROUP_DESCRIPTION_MAX}
              errors={
                shown.description === undefined ? [] : [shown.description]
              }
              onChange={(description) => {
                setDraft((previous) => ({ ...previous, description }))
              }}
            />
            <DateField
              label={DATE_LABEL}
              value={dateFieldValue(draft.date)}
              {...(shown.date === undefined ? {} : { error: shown.date })}
              onValueChange={(value) => {
                setDraft((previous) =>
                  withGroupDate(previous, value, new Date())
                )
              }}
            />
            <PanelBoundary
              pending={<LoadingState label={LOADING_CATEGORIES} />}
            >
              <GroupCategoryField
                userId={userId}
                value={draft.categoryId}
                errors={shown.category === undefined ? [] : [shown.category]}
                onChange={(categoryId) => {
                  setDraft((previous) => ({ ...previous, categoryId }))
                }}
              />
            </PanelBoundary>
          </div>
        </form>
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
