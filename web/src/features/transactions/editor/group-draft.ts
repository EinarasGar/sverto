import type { GroupTransactionItem } from "@/api"

import type { LedgerGroupRow } from "../api"

import { parseEditorDate } from "./date-input"
import {
  CATEGORY_REQUIRED,
  DATE_REQUIRED,
  DESCRIPTION_REQUIRED,
  DESCRIPTION_TOO_LONG,
  GROUP_DESCRIPTION_MAX,
} from "./group-copy"

export interface GroupEditorDraft {
  readonly description: string
  readonly date: number | null
  readonly categoryId: number | null
}

export type GroupEditorField = "description" | "date" | "category"

export type GroupEditorErrors = Partial<Record<GroupEditorField, string>>

export function groupEditorDraft(group: LedgerGroupRow): GroupEditorDraft {
  return {
    description: group.raw.description,
    date: group.raw.date,
    categoryId: group.raw.category_id,
  }
}

export function withGroupDate(
  draft: GroupEditorDraft,
  day: string,
  now: Date
): GroupEditorDraft {
  return { ...draft, date: parseEditorDate(day, now).date }
}

export function groupEditorErrors(draft: GroupEditorDraft): GroupEditorErrors {
  const errors: GroupEditorErrors = {}
  const description = draft.description.trim()

  if (description === "") errors.description = DESCRIPTION_REQUIRED
  else if (description.length > GROUP_DESCRIPTION_MAX)
    errors.description = DESCRIPTION_TOO_LONG

  if (draft.date === null) errors.date = DATE_REQUIRED

  if (draft.categoryId === null) errors.category = CATEGORY_REQUIRED

  return errors
}

export function isGroupEditorDraftValid(draft: GroupEditorDraft): boolean {
  return Object.keys(groupEditorErrors(draft)).length === 0
}

export function isGroupEditorDraftDirty(
  group: LedgerGroupRow,
  draft: GroupEditorDraft
): boolean {
  return (
    draft.description !== group.raw.description ||
    draft.date !== group.raw.date ||
    draft.categoryId !== group.raw.category_id
  )
}

// The group PUT deletes any member its `transactions` omits, so the children are passed
// through by reference.
export function editedGroup(
  group: LedgerGroupRow,
  draft: GroupEditorDraft
): GroupTransactionItem | null {
  if (!isGroupEditorDraftValid(draft)) return null
  if (draft.date === null || draft.categoryId === null) return null
  return {
    ...group.raw,
    description: draft.description.trim(),
    date: draft.date,
    category_id: draft.categoryId,
    transactions: group.raw.transactions,
  }
}
