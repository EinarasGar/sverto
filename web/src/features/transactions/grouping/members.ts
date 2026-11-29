import { isValid, parse } from "date-fns"

import type { GroupTransactionItem } from "@/api"

import type { LedgerGroupRow, LedgerTransactionRow } from "../api"
import { transactionCategoryId } from "../api"
import { dateFieldValue, isoDay } from "../editor/date-input"

import {
  CATEGORY_REQUIRED,
  DATE_REQUIRED,
  DESCRIPTION_REQUIRED,
  DESCRIPTION_TOO_LONG,
  MEMBERS_NONE_ADDED,
  MEMBERS_TOO_FEW,
} from "./copy"

export const DESCRIPTION_MAX = 500

const ISO_DAY = "yyyy-MM-dd"

export type GroupComposerMode = "create" | "add"

export interface GroupDraft {
  readonly description: string
  readonly date: string
  // The seeded timestamp, kept as is while the day is unchanged so an untouched date is
  // never rewritten to local midnight.
  readonly seededDate: number | null
  readonly categoryId: number | null
  readonly members: readonly LedgerTransactionRow[]
}

export type GroupDraftField = "description" | "date" | "category" | "members"

export type GroupDraftErrors = Partial<Record<GroupDraftField, string>>

function secondsOf(draft: GroupDraft): number | null {
  if (
    draft.seededDate !== null &&
    dateFieldValue(draft.seededDate) === draft.date
  ) {
    return draft.seededDate
  }
  const parsed = parse(draft.date, ISO_DAY, new Date())
  return isValid(parsed) ? Math.floor(parsed.getTime() / 1000) : null
}

function latestDate(members: readonly LedgerTransactionRow[]): number | null {
  let latest: number | null = null
  for (const member of members) {
    const seconds = member.raw.date
    if (latest === null || seconds > latest) latest = seconds
  }
  return latest
}

function sharedDescription(members: readonly LedgerTransactionRow[]): string {
  const first = members[0]
  if (first === undefined) return ""
  const shared = first.description.primary
  return members.every((member) => member.description.primary === shared)
    ? shared
    : ""
}

// Read off the transaction, not the resolved category, so a member whose category is missing
// from the page's lookup tables still counts.
function sharedCategory(
  members: readonly LedgerTransactionRow[]
): number | null {
  const ids = new Set<number>()
  for (const member of members) {
    const categoryId = transactionCategoryId(member.raw)
    if (categoryId !== null) ids.add(categoryId)
  }
  if (ids.size !== 1) return null
  const [only] = ids
  return only ?? null
}

export function seedGroupDraft(
  members: readonly LedgerTransactionRow[],
  now: Date
): GroupDraft {
  const latest = latestDate(members)
  return {
    description: sharedDescription(members),
    date: latest === null ? isoDay(now) : dateFieldValue(latest),
    seededDate: latest,
    categoryId: sharedCategory(members),
    members,
  }
}

export function seedAddDraft(
  group: LedgerGroupRow,
  members: readonly LedgerTransactionRow[]
): GroupDraft {
  return {
    description: group.raw.description,
    date: dateFieldValue(group.raw.date),
    seededDate: group.raw.date,
    categoryId: group.raw.category_id,
    members,
  }
}

export function withMember(
  draft: GroupDraft,
  member: LedgerTransactionRow
): GroupDraft {
  if (draft.members.some((held) => held.transactionId === member.transactionId))
    return draft
  return { ...draft, members: [...draft.members, member] }
}

export function withoutMember(
  draft: GroupDraft,
  transactionId: string
): GroupDraft {
  return {
    ...draft,
    members: draft.members.filter(
      (member) => member.transactionId !== transactionId
    ),
  }
}

export function groupDraftErrors(
  draft: GroupDraft,
  mode: GroupComposerMode
): GroupDraftErrors {
  const errors: Record<string, string> = {}
  const description = draft.description.trim()

  if (description === "") errors.description = DESCRIPTION_REQUIRED
  else if (description.length > DESCRIPTION_MAX)
    errors.description = DESCRIPTION_TOO_LONG

  if (secondsOf(draft) === null) errors.date = DATE_REQUIRED

  if (draft.categoryId === null) errors.category = CATEGORY_REQUIRED

  const minimum = mode === "create" ? 2 : 1
  if (draft.members.length < minimum) {
    errors.members = mode === "create" ? MEMBERS_TOO_FEW : MEMBERS_NONE_ADDED
  }

  return errors
}

export interface ResolvedGroupDraft {
  readonly description: string
  readonly date: number
  readonly categoryId: number
  readonly members: readonly LedgerTransactionRow[]
}

export function resolveGroupDraft(
  draft: GroupDraft,
  mode: GroupComposerMode
): ResolvedGroupDraft | null {
  const date = secondsOf(draft)
  if (Object.keys(groupDraftErrors(draft, mode)).length > 0) return null
  if (date === null || draft.categoryId === null) return null
  return {
    description: draft.description.trim(),
    date,
    categoryId: draft.categoryId,
    members: draft.members,
  }
}

// The group PUT deletes any current member the array omits, so the held rows lead the list.
export function projectedGroup(
  group: LedgerGroupRow,
  resolved: ResolvedGroupDraft
): GroupTransactionItem {
  const held = new Set(
    group.raw.transactions.map((child) => child.transaction_id)
  )
  return {
    ...group.raw,
    description: resolved.description,
    date: resolved.date,
    category_id: resolved.categoryId,
    transactions: [
      ...group.raw.transactions,
      ...resolved.members
        .filter((member) => !held.has(member.transactionId))
        .map((member) => member.raw),
    ],
  }
}

export function addedMemberIds(
  group: LedgerGroupRow,
  resolved: ResolvedGroupDraft
): readonly string[] {
  const held = new Set(
    group.raw.transactions.map((child) => child.transaction_id)
  )
  return resolved.members
    .map((member) => member.transactionId)
    .filter((transactionId) => !held.has(transactionId))
}
