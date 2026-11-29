import { Link } from "@tanstack/react-router"

import { APP_NAME } from "./navigation"
import { NavDrawer } from "./nav-drawer"
import { ProfileMenu } from "./profile-menu"
import { SearchButton } from "./search-trigger"
import { SidebarTrigger } from "./sidebar-trigger"

// Present whether or not it holds the trigger, so the page does not move when the sidebar
// collapses and the trigger arrives here.
export function DesktopTopBar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean
  onToggle: () => void
}) {
  return (
    <header data-slot="top-bar">
      {collapsed ? (
        <SidebarTrigger collapsed={collapsed} onToggle={onToggle} />
      ) : null}
    </header>
  )
}

export function CompactTopBar() {
  return (
    <header data-slot="top-bar" data-compact="">
      <NavDrawer />
      <Link to="/" activeOptions={{ exact: true }} data-slot="app-home">
        {APP_NAME}
      </Link>
      <SearchButton />
      <ProfileMenu variant="bar" />
    </header>
  )
}
