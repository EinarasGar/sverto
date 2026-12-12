import { toast } from "@/components/primitives/toast"

export function accountCreatedToast(input: {
  name: string
  onUndo?: () => void
}): void {
  toast.add({
    type: "success",
    title: `${input.name} added`,
    ...(input.onUndo === undefined
      ? {}
      : { actionProps: { children: "Undo", onClick: input.onUndo } }),
  })
}

export function accountUpdatedToast(input: {
  name: string
  onUndo: () => void
}): void {
  toast.add({
    type: "success",
    title: `${input.name} saved`,
    actionProps: { children: "Undo", onClick: input.onUndo },
  })
}

export function accountUpdateUndoneToast(name: string): void {
  toast.add({ type: "info", title: `Change to ${name} undone` })
}

export function accountDeletedToast(name: string): void {
  toast.add({ type: "success", title: `${name} deleted` })
}

export function accountHiddenToast(name: string, hidden: boolean): void {
  toast.add({
    type: "success",
    title: hidden ? `${name} hidden` : `${name} shown`,
  })
}
