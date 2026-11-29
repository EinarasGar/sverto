import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

import { authMeQueryOptions } from "@/auth"
import { AppShell } from "@/components/layout/app-shell"
import { needsOnboarding } from "@/components/layout/onboarding"

function ShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}

export const Route = createFileRoute("/_auth/_shell")({
  beforeLoad: ({ context }) => {
    const me = context.queryClient.getQueryData(authMeQueryOptions().queryKey)
    if (needsOnboarding(me)) {
      throw redirect({ to: "/onboarding" })
    }
  },
  component: ShellLayout,
})
