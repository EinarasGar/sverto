import type { ReactNode } from "react"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@ui-sdk/react/drawer"
import { XIcon } from "lucide-react"

import { useShellWidth } from "./breakpoints"

export function AdaptiveSheet({
  open,
  onOpenChange,
  title,
  description,
  headerActions,
  footer,
  children,
  initialFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  headerActions?: ReactNode
  footer?: ReactNode
  children: ReactNode
  initialFocus?: () => HTMLElement | null
}) {
  const bottom = useShellWidth() === "phone"

  return (
    <Drawer
      side={bottom ? "bottom" : "right"}
      open={open}
      onOpenChange={(next) => onOpenChange(next)}
    >
      <DrawerBackdrop />
      <DrawerContent
        data-adaptive-sheet={bottom ? "bottom" : "docked"}
        {...(initialFocus === undefined ? {} : { initialFocus })}
      >
        <div data-slot="adaptive-sheet-header">
          <div data-slot="adaptive-sheet-title">
            <DrawerTitle>{title}</DrawerTitle>
            {description ? (
              <DrawerDescription>{description}</DrawerDescription>
            ) : null}
          </div>
          {headerActions ? (
            <div data-slot="adaptive-sheet-actions">{headerActions}</div>
          ) : null}
        </div>
        <DrawerClose>
          <XIcon aria-hidden="true" />
          <span data-slot="visually-hidden">Close</span>
        </DrawerClose>
        <div data-slot="adaptive-sheet-body">{children}</div>
        {footer ? <div data-slot="adaptive-sheet-footer">{footer}</div> : null}
      </DrawerContent>
    </Drawer>
  )
}
