import { SignIn, SignUp, useAuth as useClerkAuth } from "@clerk/clerk-react"

import { LoadingState } from "@/components/states"

export function ClerkSignInScreen() {
  const clerk = useClerkAuth()
  if (!clerk.isLoaded) return <LoadingState label="Loading sign-in" />
  if (clerk.isSignedIn) return <LoadingState label="Loading your account" />
  return <SignIn routing="hash" signUpUrl="/signup" fallbackRedirectUrl="/" />
}

export function ClerkSignUpScreen() {
  const clerk = useClerkAuth()
  if (!clerk.isLoaded) return <LoadingState label="Loading sign-in" />
  if (clerk.isSignedIn) return <LoadingState label="Loading your account" />
  return <SignUp routing="hash" signInUrl="/login" fallbackRedirectUrl="/" />
}
