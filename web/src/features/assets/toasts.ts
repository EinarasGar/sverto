import { toast } from "@/components/primitives/toast"

export function valuationAddedToast(): void {
  toast.add({ type: "success", title: "Valuation added" })
}

export function valuationSavedToast(): void {
  toast.add({ type: "success", title: "Valuation saved" })
}

export function valuationDeletedToast(onUndo: () => void): void {
  toast.add({
    type: "success",
    title: "Valuation deleted",
    actionProps: { children: "Undo", onClick: onUndo },
  })
}

export function valuationRestoredToast(): void {
  toast.add({ type: "success", title: "Valuation restored" })
}

export function pairAddedToast(): void {
  toast.add({ type: "success", title: "Pricing asset added" })
}

export function pairRemovedToast(): void {
  toast.add({ type: "success", title: "Pricing asset removed" })
}

export function sourceSavedToast(): void {
  toast.add({ type: "success", title: "Source saved" })
}
