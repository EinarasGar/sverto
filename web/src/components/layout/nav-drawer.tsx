import { useState } from "react"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer"
import { XIcon } from "lucide-react"

import { APP_NAME, RAIL_NAV, SECONDARY_NAV } from "./navigation"
import { NavLinks } from "./nav-links"

export function NavDrawer() {
  const [open, setOpen] = useState(false)

  return (
    <Drawer side="left" open={open} onOpenChange={setOpen}>
      <DrawerTrigger aria-expanded={open}>Menu</DrawerTrigger>
      <DrawerBackdrop />
      <DrawerContent>
        <div data-slot="sheet-header">
          <DrawerTitle>{APP_NAME}</DrawerTitle>
        </div>
        <DrawerClose>
          <XIcon />
          <span data-slot="visually-hidden">Close</span>
        </DrawerClose>
        <NavLinks
          items={RAIL_NAV}
          label="Primary"
          orientation="vertical"
          onNavigate={() => setOpen(false)}
        />
        <NavLinks
          items={SECONDARY_NAV}
          label="Secondary"
          orientation="vertical"
          size="sm"
          onNavigate={() => setOpen(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}
