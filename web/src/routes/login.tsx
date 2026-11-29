import { createFileRoute, redirect } from "@tanstack/react-router"
import { z } from "zod"

import { env } from "@/lib/env"
import { isSafeRedirect } from "@/components/layout/onboarding"
import {
  RootErrorPanel,
  RootPending,
} from "@/components/layout/route-boundaries"
import { AuthShell, SignInScreen } from "@/features/auth-screens"

const loginSearchSchema = z.object({
  redirect: z.string().optional(),
})

function LoginRoute() {
  return (
    <AuthShell>
      <SignInScreen />
    </AuthShell>
  )
}

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  beforeLoad: ({ context, search }) => {
    if (env.authProvider === "noauth") return
    if (!context.auth.isAuthenticated) return
    if (isSafeRedirect(search.redirect)) {
      throw redirect({ href: search.redirect })
    }
    throw redirect({ to: "/" })
  },
  component: LoginRoute,
  errorComponent: RootErrorPanel,
  pendingComponent: RootPending,
})
