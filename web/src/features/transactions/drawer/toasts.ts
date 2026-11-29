import { toast } from "@/components/primitives/toast"
import { countOf } from "@/lib/format"

import type { VisibilityIntent } from "../api"

const VISIBILITY_DONE: Record<VisibilityIntent, (count: string) => string> = {
  markReviewed: (count) => `Marked ${count} reviewed`,
  markUnreviewed: (count) => `Marked ${count} unreviewed`,
}

export function visibilityChangedToast(input: {
  intent: VisibilityIntent
  count: number
  onUndo: () => void
}): void {
  toast.add({
    type: "success",
    title: VISIBILITY_DONE[input.intent](countOf(input.count, "transaction")),
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function markedReviewedToast(input: {
  onUndo: () => void
  description?: string
}): void {
  toast.add({
    type: "success",
    title: "Marked reviewed",
    description: input.description,
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function restoredToast(): void {
  toast.add({ type: "info", title: "Marked unreviewed" })
}

export function groupDeletedToast(): void {
  toast.add({ type: "success", title: "Group deleted" })
}

export function deletedToast(): void {
  toast.add({ type: "success", title: "Transaction deleted" })
}

export function notFoundToast(): void {
  toast.add({ type: "warning", title: "Transaction not found" })
}
