import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { SETTINGS_SECTIONS, SettingsScreen } from "@/features/settings"
import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"

import { optionalText } from "../../-search"

const settingsSearchSchema = z.object({
  section: z.enum(SETTINGS_SECTIONS).default("general").catch("general"),
  connection: optionalText,
  oauthCode: optionalText,
  oauthState: optionalText,
  oauthError: optionalText,
})

function SettingsRoute() {
  const search = Route.useSearch()
  return (
    <SettingsScreen section={search.section} connectionId={search.connection} />
  )
}

export const Route = createFileRoute("/_auth/_shell/settings")({
  validateSearch: settingsSearchSchema,
  component: SettingsRoute,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
