import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"

import "./styles"
import { AuthProvider, type AuthSession } from "@/auth"
import { queryClient } from "@/lib/query"
import { AppRouterProvider } from "@/components/layout/app-router-provider"
import { ShellWidthProvider } from "@/components/layout/breakpoints"
import {
  RootErrorPanel,
  RouteNotFound,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { Toaster } from "@/components/primitives/toast"
import { ThemeProvider } from "@/components/theme-provider"
import { routeTree } from "./routeTree.gen"

const router = createRouter({
  routeTree,
  context: { queryClient, auth: undefined as unknown as AuthSession },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  defaultPendingComponent: RoutePending,
  defaultErrorComponent: RootErrorPanel,
  defaultNotFoundComponent: RouteNotFound,
  defaultPendingMs: 150,
  defaultPendingMinMs: 200,
  scrollRestoration: true,
  scrollToTopSelectors: ['[data-slot="app-main"]'],
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ShellWidthProvider>
      <ThemeProvider defaultTheme="system">
        <QueryClientProvider client={queryClient}>
          <Toaster />
          <AuthProvider>
            <AppRouterProvider router={router} queryClient={queryClient} />
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ShellWidthProvider>
  </StrictMode>
)
