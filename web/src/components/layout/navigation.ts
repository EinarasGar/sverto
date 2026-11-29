import type { LinkProps } from "@tanstack/react-router"
import {
  ChartLineIcon,
  HouseIcon,
  LandmarkIcon,
  ReceiptIcon,
  Settings2Icon,
  SparklesIcon,
  UploadIcon,
  type LucideIcon,
} from "lucide-react"

export type NavId =
  | "dashboard"
  | "transactions"
  | "portfolio"
  | "accounts"
  | "imports"
  | "myra"
  | "settings"

export interface NavDestination {
  id: NavId
  label: string
  icon: LucideIcon
  link: LinkProps
  match: readonly string[]
  exact?: boolean
}

const DASHBOARD: NavDestination = {
  id: "dashboard",
  label: "Home",
  icon: HouseIcon,
  link: { to: "/" },
  match: ["/"],
  exact: true,
}

const TRANSACTIONS: NavDestination = {
  id: "transactions",
  label: "Transactions",
  icon: ReceiptIcon,
  link: { to: "/transactions" },
  match: ["/transactions"],
}

const PORTFOLIO: NavDestination = {
  id: "portfolio",
  label: "Portfolio",
  icon: ChartLineIcon,
  link: { to: "/portfolio" },
  match: ["/portfolio"],
}

const ACCOUNTS: NavDestination = {
  id: "accounts",
  label: "Accounts",
  icon: LandmarkIcon,
  link: { to: "/accounts" },
  match: ["/accounts", "/properties"],
}

const IMPORTS: NavDestination = {
  id: "imports",
  label: "Imports",
  icon: UploadIcon,
  link: { to: "/imports" },
  match: ["/imports"],
}

const MYRA: NavDestination = {
  id: "myra",
  label: "Myra",
  icon: SparklesIcon,
  link: { to: "/ai-chat" },
  match: ["/ai-chat"],
}

const SETTINGS: NavDestination = {
  id: "settings",
  label: "Settings",
  icon: Settings2Icon,
  link: { to: "/settings" },
  match: ["/settings"],
}

export const RAIL_NAV: readonly NavDestination[] = [
  DASHBOARD,
  TRANSACTIONS,
  PORTFOLIO,
  ACCOUNTS,
  IMPORTS,
  MYRA,
]

export const SECONDARY_NAV: readonly NavDestination[] = [SETTINGS]

export const SETTINGS_NAV = SETTINGS

export const DESTINATIONS: readonly NavDestination[] = [
  DASHBOARD,
  TRANSACTIONS,
  PORTFOLIO,
  ACCOUNTS,
  IMPORTS,
  MYRA,
  SETTINGS,
]

export function navBadgeText(count: number): string {
  return count > 99 ? "99+" : String(count)
}

function matchedPrefix(
  destination: NavDestination,
  pathname: string
): string | undefined {
  return destination.match.find((prefix) =>
    destination.exact === true
      ? pathname === prefix
      : pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

export function isDestinationActive(
  destination: NavDestination,
  pathname: string
): boolean {
  return matchedPrefix(destination, pathname) !== undefined
}

export function activeDestinationId(
  items: readonly NavDestination[],
  pathname: string
): NavId | undefined {
  const candidates = items.filter((item) => isDestinationActive(item, pathname))
  const prefixLength = (item: NavDestination) =>
    matchedPrefix(item, pathname)?.length ?? 0
  return candidates.reduce<NavDestination | undefined>(
    (best, candidate) =>
      best === undefined || prefixLength(candidate) > prefixLength(best)
        ? candidate
        : best,
    undefined
  )?.id
}

export function destinationFor(pathname: string): NavDestination | undefined {
  const id = activeDestinationId(DESTINATIONS, pathname)
  return DESTINATIONS.find((destination) => destination.id === id)
}

export const APP_NAME = "Sverto"

export function titleForPathname(pathname: string): string {
  const destination = destinationFor(pathname)
  if (!destination) return APP_NAME
  return `${destination.label} · ${APP_NAME}`
}
