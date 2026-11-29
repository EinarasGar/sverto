import { toast } from "@/components/primitives/toast"

const TIMEOUT_MS = 8000

export function groupUpdatedToast(input: { onUndo: () => void }): void {
  toast.add({
    type: "success",
    timeout: TIMEOUT_MS,
    title: "Group saved",
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function groupUpdateUndoneToast(): void {
  toast.add({ type: "info", timeout: TIMEOUT_MS, title: "Group change undone" })
}

export function groupUpdateUndoFailedToast(message: string): void {
  toast.add({ type: "error", title: "Undo failed", description: message })
}
