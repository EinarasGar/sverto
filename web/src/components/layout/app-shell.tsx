import { useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { useShortcut } from "@ui-sdk/react/shortcuts"

import { useShellWidth } from "./breakpoints"
import { PageContainer } from "./page-container"
import { SideNav } from "./side-nav"
import { SIDEBAR_SHORTCUT } from "./sidebar-trigger"
import { CompactTopBar, DesktopTopBar } from "./top-bar"

const SIDEBAR_STORAGE_KEY = "sidebar_state"

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "collapsed"
  } catch {
    return false
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const width = useShellWidth()
  const compact = width === "phone" || width === "stacked"
  const [collapsed, setCollapsed] = useState(readCollapsed)

  const setSidebar = (next: boolean) => {
    setCollapsed(next)
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "collapsed" : "expanded")
    } catch {
      // Private windows can refuse storage; the sidebar still toggles for this visit.
    }
  }

  const toggleSidebar = () => setSidebar(!collapsed)

  // The trigger lives in the sidebar while it is open and in the page bar once it is
  // collapsed, so a click unmounts the button that had focus; focus follows it across.
  const toggleFromTrigger = () => {
    flushSync(toggleSidebar)
    document
      .querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')
      ?.focus()
  }

  useShortcut(compact ? null : SIDEBAR_SHORTCUT, toggleSidebar)

  return (
    <div data-slot="app-shell" data-width={width}>
      <a href="#main-content" data-slot="skip-link">
        Skip to content
      </a>
      {compact ? null : (
        <SideNav collapsed={collapsed} onToggle={toggleFromTrigger} />
      )}
      <div data-slot="app-frame">
        {compact ? (
          <CompactTopBar />
        ) : (
          <DesktopTopBar collapsed={collapsed} onToggle={toggleFromTrigger} />
        )}
        <main
          id="main-content"
          tabIndex={-1}
          data-slot="app-main"
          data-scroll-restoration-id="app-main"
        >
          <PageContainer>{children}</PageContainer>
        </main>
      </div>
    </div>
  )
}
