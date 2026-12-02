import { useCallback, useEffect, useLayoutEffect } from "react"
import type { RefObject } from "react"

import type { AssetRef } from "@/lib/domain/refs"
import { assetLabel } from "@/lib/domain/refs"
import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type { UserId } from "@/lib/query"

import type { AmountSuggestion } from "./amount-suggestion"
import type { EditorDraft } from "./draft"
import { EditorForm } from "./editor-form"
import { firstControl } from "./focus"
import type { EditorTypeView } from "./layout"
import { useEditorReferences } from "./references"
import { withStartingAccount } from "./form-rules"
import type { EditorFieldErrors } from "./validation"

// Mounted with the fields, so focus arrives with the form rather than with its loader.
export function FocusFirstControl({
  scope,
}: {
  scope: RefObject<HTMLElement | null>
}) {
  useEffect(() => {
    const root = scope.current
    if (root === null) return
    // The sheet opens with focus on its first button, the type; typing starts in the
    // first field instead. Focus already in a field stays where it is.
    const active = document.activeElement
    if (active instanceof HTMLInputElement && root.contains(active)) return
    firstControl(root)?.focus()
  }, [scope])
  return null
}

export function EditorFormWithReferences({
  userId,
  isNew,
  view,
  draft,
  onDraft,
  onDraftUpdate,
  suggestion,
  onType,
  startingAccountId,
  onStart,
  errors,
  knownAssets,
  lookupAsset,
  onAssetResolved,
}: {
  userId: UserId
  isNew: boolean
  view: EditorTypeView
  draft: EditorDraft
  onDraft: (draft: EditorDraft) => void
  onDraftUpdate: (update: (draft: EditorDraft) => EditorDraft) => void
  suggestion: AmountSuggestion | null
  onType: (
    type: TransactionTypeTag,
    isCurrency: (assetId: number) => boolean
  ) => void
  // The account a new, untouched form starts with; null once the form has been touched.
  startingAccountId: string | null
  onStart: (draft: EditorDraft) => void
  errors: EditorFieldErrors
  knownAssets: readonly AssetRef[]
  lookupAsset: (assetId: number | null) => AssetRef | null
  onAssetResolved: (asset: AssetRef) => void
}) {
  const references = useEditorReferences(userId)

  // Before paint, so the form never shows empty and then fills.
  useLayoutEffect(() => {
    if (startingAccountId === null) return
    const started = withStartingAccount(
      view,
      draft,
      startingAccountId,
      references
    )
    if (started !== draft) onStart(started)
  }, [startingAccountId, view, draft, references, onStart])

  const lookupAny = useCallback(
    (assetId: number | null): AssetRef | null =>
      assetId === null
        ? null
        : (lookupAsset(assetId) ?? references.currencyById[assetId] ?? null),
    [lookupAsset, references]
  )

  const assetName = useCallback(
    (assetId: number | null): string | null => {
      const known = lookupAny(assetId)
      return known === null ? null : assetLabel(known)
    },
    [lookupAny]
  )

  return (
    <EditorForm
      userId={userId}
      isNew={isNew}
      view={view}
      draft={draft}
      onDraft={onDraft}
      onDraftUpdate={onDraftUpdate}
      suggestion={suggestion}
      onType={(type) => {
        onType(
          type,
          (assetId) => references.currencyById[assetId] !== undefined
        )
      }}
      errors={errors}
      references={references}
      knownAssets={knownAssets}
      onAssetResolved={onAssetResolved}
      assetName={assetName}
      lookupAsset={lookupAny}
    />
  )
}
