import { Link } from "@tanstack/react-router"

import { APP_NAME, RAIL_NAV, SECONDARY_NAV } from "./navigation"
import { NavLinks } from "./nav-links"
import { ProfileMenu } from "./profile-menu"
import { SidebarSearch } from "./search-trigger"
import { SIDE_NAV_ID, SidebarTrigger } from "./sidebar-trigger"

export function SideNav({
  collapsed,
  onToggle,
}: {
  collapsed: boolean
  onToggle: () => void
}) {
  return (
    <aside
      id={SIDE_NAV_ID}
      data-slot="side-nav"
      data-state={collapsed ? "collapsed" : "expanded"}
    >
      <div data-slot="side-nav-content">
        <div data-slot="side-nav-header">
          <div data-slot="side-nav-brand">
            <Link to="/" activeOptions={{ exact: true }} data-slot="app-home">
              <img src="/favicon.svg" alt="" data-slot="app-logo" />
              <span>{APP_NAME}</span>
            </Link>
            {collapsed ? null : (
              <SidebarTrigger collapsed={collapsed} onToggle={onToggle} />
            )}
          </div>
          <SidebarSearch />
        </div>
        <div data-slot="side-nav-body">
          <NavLinks
            items={RAIL_NAV}
            label="Primary"
            orientation="vertical"
            iconOnly={collapsed}
          />
          <NavLinks
            items={SECONDARY_NAV}
            label="Secondary"
            orientation="vertical"
            size="sm"
            iconOnly={collapsed}
          />
        </div>
        <div data-slot="side-nav-footer">
          <ProfileMenu variant="sidebar" />
        </div>
      </div>
    </aside>
  )
}
