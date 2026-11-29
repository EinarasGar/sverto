import type { ComponentProps } from "react"
import { useLinkProps } from "@tanstack/react-router"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@ui-sdk/react/navigation-menu"

import { useUserId } from "@/auth"
import { useShellWidth } from "@/components/layout/breakpoints"
import { navBadgeText } from "@/components/layout/navigation"
import { useAccountConnectors } from "@/features/accounts/api"

import type { SettingsSection } from "./nav"
import { SETTINGS_SECTION_LIST } from "./nav"

// The router's Link marks itself aria-current for every section (they share a path), so
// the menu's `current` decides instead.
function SectionLink({
  section,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { section: SettingsSection }) {
  const {
    "aria-current": _current,
    ref: _ref,
    ...linkProps
  } = useLinkProps({ to: "/settings", search: { section }, activeProps: {} })
  return <a {...linkProps} data-status={undefined} {...props} />
}

export function SettingsSectionRail({ section }: { section: SettingsSection }) {
  const width = useShellWidth()
  const connectors = useAccountConnectors(useUserId())
  const needsAttention = connectors.data?.needsAttentionCount ?? 0

  return (
    <NavigationMenu
      aria-label="Settings"
      orientation={
        width === "tight" || width === "full" ? "vertical" : "horizontal"
      }
    >
      <NavigationMenuList>
        {SETTINGS_SECTION_LIST.map((entry) => {
          const attention = entry.id === "connections" && needsAttention > 0
          return (
            <NavigationMenuItem key={entry.id}>
              <NavigationMenuLink
                current={entry.id === section}
                render={<SectionLink section={entry.id} />}
                {...(attention
                  ? {
                      "aria-label": `${entry.label}, ${String(needsAttention)} need attention`,
                    }
                  : {})}
              >
                {attention
                  ? `${entry.label} (${navBadgeText(needsAttention)})`
                  : entry.label}
              </NavigationMenuLink>
            </NavigationMenuItem>
          )
        })}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
