import { toast } from "@/components/primitives/toast"
import { countOf } from "@/lib/format"

const REVERSIBLE_TIMEOUT_MS = 8000

function transactions(count: number): string {
  return countOf(count, "transaction")
}

export function groupedToast(input: { count: number; onUndo: () => void }) {
  toast.add({
    type: "success",
    timeout: REVERSIBLE_TIMEOUT_MS,
    title: `Grouped ${transactions(input.count)}`,
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function ungroupedToast(count: number) {
  toast.add({
    type: "info",
    timeout: REVERSIBLE_TIMEOUT_MS,
    title: `Ungrouped ${transactions(count)}`,
  })
}

export function addedToGroupToast(input: {
  count: number
  description: string
  onUndo: () => void
}) {
  toast.add({
    type: "success",
    timeout: REVERSIBLE_TIMEOUT_MS,
    title: `Added ${transactions(input.count)} to “${input.description}”`,
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function removedFromGroupToast(input: {
  description: string
  groupDescription: string
  onUndo: () => void
}) {
  toast.add({
    type: "success",
    timeout: REVERSIBLE_TIMEOUT_MS,
    title: `Removed “${input.description}” from “${input.groupDescription}”`,
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function returnedToGroupToast(description: string) {
  toast.add({
    type: "info",
    timeout: REVERSIBLE_TIMEOUT_MS,
    title: `Returned “${description}” to the group`,
  })
}

export function undoFailedToast(message: string) {
  toast.add({ type: "error", title: "Undo failed", description: message })
}

export function removeFailedToast(message: string) {
  toast.add({ type: "error", title: "That did not save", description: message })
}
