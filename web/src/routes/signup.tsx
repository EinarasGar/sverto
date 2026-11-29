import { createFileRoute, redirect } from "@tanstack/react-router"

import { env } from "@/lib/env"
import {
  RootErrorPanel,
  RootPending,
} from "@/components/layout/route-boundaries"
import { AuthShell, SignUpScreen } from "@/features/auth-screens"

function SignupRoute() {
  return (
    <AuthShell>
      <SignUpScreen />
    </AuthShell>
  )
}

export const Route = createFileRoute("/signup")({
  beforeLoad: ({ context }) => {
    if (env.authProvider === "noauth") return
    if (context.auth.isAuthenticated) {
      throw redirect({ to: "/" })
    }
  },
  component: SignupRoute,
  errorComponent: RootErrorPanel,
  pendingComponent: RootPending,
})
