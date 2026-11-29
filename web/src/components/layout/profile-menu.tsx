import { Link, useNavigate } from "@tanstack/react-router"
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"

import { useAuth, useAuthMe } from "@/auth"
import { env } from "@/lib/env"
import { isTheme, THEME_OPTIONS, useTheme } from "@/components/theme-provider"

import { SETTINGS_NAV } from "./navigation"

export function ProfileMenu({ variant }: { variant: "sidebar" | "bar" }) {
  const { isAuthenticated, signOut } = useAuth()
  const me = useAuthMe(isAuthenticated)
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  const username = me.data?.user_metadata?.username ?? "Profile"
  const initials = username
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("")
  const imageUrl = me.data?.user_metadata?.image_url
  const canSignOut = env.authProvider !== "noauth"

  return (
    <Menu>
      <MenuTrigger aria-label={variant === "bar" ? username : undefined}>
        <Avatar>
          {imageUrl == null ? null : <AvatarImage src={imageUrl} alt="" />}
          <AvatarFallback aria-hidden="true">{initials}</AvatarFallback>
        </Avatar>
        {variant === "sidebar" ? (
          <>
            <span>{username}</span>
            <ChevronsUpDownIcon />
          </>
        ) : null}
      </MenuTrigger>
      <MenuContent
        className="min-w-56"
        side={variant === "sidebar" ? "right" : undefined}
        align="end"
        sideOffset={4}
      >
        <MenuRadioGroup
          value={theme}
          onValueChange={(next) => {
            if (isTheme(next)) setTheme(next)
          }}
        >
          <MenuGroupLabel>Theme</MenuGroupLabel>
          {THEME_OPTIONS.map((option) => (
            <MenuRadioItem key={option.value} value={option.value}>
              <MenuItemIndicator>
                <CheckIcon />
              </MenuItemIndicator>
              {option.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem render={<Link {...SETTINGS_NAV.link} />}>
          {SETTINGS_NAV.label}
        </MenuItem>
        <MenuItem
          render={<Link to="/settings" search={{ section: "connections" }} />}
        >
          Connections
        </MenuItem>
        {canSignOut ? <MenuSeparator /> : null}
        {canSignOut ? (
          <MenuItem
            onSelect={async () => {
              await signOut()
              await navigate({ to: "/login" })
            }}
          >
            Sign out
          </MenuItem>
        ) : null}
      </MenuContent>
    </Menu>
  )
}
