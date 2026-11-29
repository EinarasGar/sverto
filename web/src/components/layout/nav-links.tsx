import type { ComponentProps, MouseEvent } from "react"
import {
  useLinkProps,
  useRouterState,
  type LinkProps,
} from "@tanstack/react-router"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@ui-sdk/react/navigation-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip"

import { activeDestinationId, type NavDestination } from "./navigation"

// The router's Link marks itself aria-current whenever its path matches, which would
// override the navigation part's own current state; the nav decides what is current.
function RouterLink({
  link,
  onNavigate,
  onClick,
  ...props
}: Omit<ComponentProps<"a">, "href"> & {
  link: LinkProps
  onNavigate: (() => void) | undefined
}) {
  const {
    "aria-current": _current,
    ref: _ref,
    ...linkProps
  } = useLinkProps({
    ...link,
    activeProps: {},
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event)
      onNavigate?.()
    },
  } as Parameters<typeof useLinkProps>[0])
  return <a {...linkProps} data-status={undefined} {...props} />
}

export function NavLinks({
  items,
  label,
  orientation,
  size,
  iconOnly = false,
  onNavigate,
}: {
  items: readonly NavDestination[]
  label: string
  orientation: "horizontal" | "vertical"
  size?: "sm"
  iconOnly?: boolean
  onNavigate?: () => void
}) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const current = activeDestinationId(items, pathname)

  return (
    <NavigationMenu
      aria-label={label}
      orientation={orientation}
      data-size={size}
    >
      <NavigationMenuList>
        {items.map((destination) => {
          const link = (
            <NavigationMenuLink
              current={destination.id === current}
              render={
                <RouterLink link={destination.link} onNavigate={onNavigate} />
              }
            >
              <destination.icon />
              <span>{destination.label}</span>
            </NavigationMenuLink>
          )
          return (
            <NavigationMenuItem key={destination.id}>
              {iconOnly ? (
                <Tooltip>
                  <TooltipTrigger render={link} />
                  <TooltipContent side="right">
                    {destination.label}
                  </TooltipContent>
                </Tooltip>
              ) : (
                link
              )}
            </NavigationMenuItem>
          )
        })}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
