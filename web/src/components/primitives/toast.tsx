/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from "react"
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  toast as toaster,
  type ToastOptions,
} from "@ui-sdk/react/toast"
import { XIcon } from "lucide-react"

import { useShellWidth } from "@/components/layout/breakpoints"

const TOAST_TIMEOUT_MS = 6000

type ToastType = "success" | "error" | "info" | "warning" | "loading"

export interface ToastAddOptions {
  id?: string
  type?: ToastType
  title?: ReactNode
  description?: ReactNode
  timeout?: number
  priority?: "high" | "low"
  actionProps?: { children: ReactNode; onClick: () => unknown }
  onClose?: () => void
}

function durationOf(options: ToastAddOptions): number {
  if (options.type === "error" || options.type === "loading") return Infinity
  if (options.timeout === 0) return Infinity
  return options.timeout ?? TOAST_TIMEOUT_MS
}

function toToastOptions(options: ToastAddOptions): ToastOptions<ReactNode> {
  const { actionProps, onClose } = options
  return {
    ...(options.id === undefined ? {} : { id: options.id }),
    type: options.type ?? "default",
    title: options.title,
    description: options.description,
    duration: durationOf(options),
    ...(options.priority === undefined
      ? {}
      : { priority: options.priority === "high" ? "assertive" : "polite" }),
    ...(actionProps === undefined
      ? {}
      : {
          action: {
            label: actionProps.children,
            onAction: () => actionProps.onClick(),
          },
        }),
    ...(onClose === undefined ? {} : { onDismiss: () => onClose() }),
  }
}

// A failure stays until dismissed: it is the only record of what did not happen.
export const toast = {
  add: (options: ToastAddOptions): string => toaster(toToastOptions(options)),
  close: (id?: string): void => {
    toaster.dismiss(id)
  },
}

// Clear of the right-docked sheet's footer, and of the bottom sheet and tab bar on a phone.
export function Toaster() {
  const phone = useShellWidth() === "phone"
  return (
    <ToastRegion side={phone ? "top" : "bottom"} align="start">
      {() => (
        <Toast>
          <ToastTitle />
          <ToastDescription />
          <ToastAction />
          <ToastClose aria-label="Dismiss">
            <XIcon />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  )
}
