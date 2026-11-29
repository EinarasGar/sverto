import { toast } from "@/components/primitives/toast"

import { CREATE_UNDONE_TITLE, CREATED_TITLE, UNDO, UPDATED_TITLE } from "./copy"

export function createdToast(input: { onUndo: () => void }): void {
  toast.add({
    type: "success",
    title: CREATED_TITLE,
    actionProps: { children: UNDO, onClick: input.onUndo },
  })
}

export function undoneCreateToast(): void {
  toast.add({ type: "info", title: CREATE_UNDONE_TITLE })
}

export function updatedToast(): void {
  toast.add({ type: "success", title: UPDATED_TITLE })
}
