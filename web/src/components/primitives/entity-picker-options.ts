import type { ReactNode } from "react"

import { formatCount } from "@/lib/format"

export const PICKER_EMPTY = "Nothing matches."
export const PICKER_SEARCHING = "Searching…"
export const PICKER_OPEN = "Show options"
export const PICKER_LOAD_MORE = "Load more"

export interface PickerOption {
  readonly value: string
  readonly label: string
  readonly subLabel?: string
  readonly group?: string
  readonly keywords?: readonly string[]
  // The mark the thing carries elsewhere (an account's chip, a category's icon), shown
  // before its label in the list and in the field once chosen.
  readonly media?: ReactNode
}

// An async source drives the list from a server search, so the picker must not filter a
// second time and the count line names the loaded page against the whole result set.
export interface PickerSearch {
  readonly query: string
  readonly onQueryChange: (query: string) => void
  readonly pending: boolean
  readonly hasMore: boolean
  readonly onLoadMore: () => void
  readonly total: number | null
}

export interface PickerGroup {
  readonly value: string
  readonly label: string
  readonly items: readonly PickerOption[]
}

export function pickerOptionMatches(
  option: PickerOption,
  query: string
): boolean {
  const trimmed = query.trim().toLowerCase()
  if (trimmed === "") return true
  const haystack = [
    option.label,
    option.subLabel ?? "",
    ...(option.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase()
  return trimmed.split(/\s+/).every((token) => haystack.includes(token))
}

export function groupPickerOptions(
  options: readonly PickerOption[]
): readonly PickerGroup[] {
  const order: string[] = []
  const members = new Map<string, PickerOption[]>()
  for (const option of options) {
    const label = option.group ?? ""
    const existing = members.get(label)
    if (existing === undefined) {
      order.push(label)
      members.set(label, [option])
      continue
    }
    existing.push(option)
  }
  return order.map((label) => ({
    value: label,
    label,
    items: members.get(label) ?? [],
  }))
}

// Only what the list itself does not show; without a status ui-sdk announces the count.
export function pickerStatusLine(
  matchCount: number,
  search: PickerSearch | undefined
): string | null {
  if (search === undefined) return null
  if (search.pending) return PICKER_SEARCHING
  if (!search.hasMore || search.total === null || matchCount === 0) return null
  return `Showing ${formatCount(matchCount)} of ${formatCount(search.total)} matches`
}
