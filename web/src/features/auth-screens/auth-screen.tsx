import { lazy, Suspense } from "react"

import { env } from "@/lib/env"
import { LoadingState } from "@/components/states"

import { DatabaseSignIn, DatabaseSignUp } from "./database-screens"
import { NoauthScreen } from "./noauth-screen"

const ClerkSignInScreen = lazy(async () => ({
  default: (await import("./clerk-screens")).ClerkSignInScreen,
}))

const ClerkSignUpScreen = lazy(async () => ({
  default: (await import("./clerk-screens")).ClerkSignUpScreen,
}))

const CLERK_LOADING = <LoadingState label="Loading sign-in" />

export function SignInScreen() {
  if (env.authProvider === "noauth") return <NoauthScreen />
  if (env.authProvider === "database") return <DatabaseSignIn />
  return (
    <Suspense fallback={CLERK_LOADING}>
      <ClerkSignInScreen />
    </Suspense>
  )
}

export function SignUpScreen() {
  if (env.authProvider === "noauth") return <NoauthScreen />
  if (env.authProvider === "database") return <DatabaseSignUp />
  return (
    <Suspense fallback={CLERK_LOADING}>
      <ClerkSignUpScreen />
    </Suspense>
  )
}
