import { useShortcutHint } from "@ui-sdk/react/shortcuts"
import { PanelLeftIcon } from "lucide-react"

export const SIDE_NAV_ID = "side-nav"
export const SIDEBAR_SHORTCUT = "mod+b"

export function SidebarTrigger({
  collapsed,
  onToggle,
}: {
  collapsed: boolean
  onToggle: () => void
}) {
  const hint = useShortcutHint(SIDEBAR_SHORTCUT)

  return (
    <button
      type="button"
      data-slot="sidebar-trigger"
      aria-controls={SIDE_NAV_ID}
      aria-expanded={!collapsed}
      aria-keyshortcuts={hint.ariaKeyshortcuts}
      onClick={onToggle}
    >
      <PanelLeftIcon />
      <span data-slot="visually-hidden">Toggle sidebar</span>
    </button>
  )
}
