import type { QueryClient } from "@tanstack/react-query"
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router"

import type { AuthSession } from "@/auth"
import { ApiErrorToaster } from "@/components/layout/api-error-toaster"
import { DocumentTitle } from "@/components/layout/document-title"
import {
  RootErrorPanel,
  RouteNotFound,
} from "@/components/layout/route-boundaries"
import { CommandPalette } from "@/components/command-palette/command-palette"

export interface AppRouterContext {
  queryClient: QueryClient
  auth: AuthSession
}

function RootLayout() {
  return (
    <>
      <DocumentTitle />
      <ApiErrorToaster />
      <Outlet />
      <CommandPalette />
    </>
  )
}

export const Route = createRootRouteWithContext<AppRouterContext>()({
  component: RootLayout,
  errorComponent: RootErrorPanel,
  notFoundComponent: RouteNotFound,
})
