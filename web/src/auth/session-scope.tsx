import { useEffect, type ReactNode } from "react"

import { registerUnauthorizedHandler } from "@/lib/api"
import { env } from "@/lib/env"
import { normalizeError, specificErrorMessage } from "@/lib/errors"
import type { NormalizedUnauthorizedError } from "@/lib/errors"
import { ErrorState, NoticeState } from "@/components/states"

import { AuthSessionContext } from "./context"
import type { AuthSession, UnavailableAuthSession } from "./types"

export function AuthSessionScope({
  session,
  onUnauthorized,
  children,
}: {
  session: AuthSession
  onUnauthorized?: (error: NormalizedUnauthorizedError) => void
  children: ReactNode
}) {
  const isAuthenticated = session.isAuthenticated

  useEffect(() => {
    if (!onUnauthorized || !isAuthenticated) return
    return registerUnauthorizedHandler(onUnauthorized)
  }, [onUnauthorized, isAuthenticated])

  return (
    <AuthSessionContext value={session}>
      {session.status === "unavailable" ? (
        <IdentityUnavailable session={session} />
      ) : (
        children
      )}
    </AuthSessionContext>
  )
}

function IdentityUnavailable({ session }: { session: UnavailableAuthSession }) {
  const error = normalizeError(session.error)
  const State =
    error.kind === "network" ||
    (error.kind === "serverError" && error.transient)
      ? NoticeState
      : ErrorState

  return (
    <div data-slot="identity-unavailable">
      <State
        headline={
          env.authProvider === "noauth"
            ? "Sverto could not be reached"
            : "Your Sverto account did not load"
        }
        body={
          error.kind === "network"
            ? "Check your connection."
            : specificErrorMessage(error)
        }
        actions={[
          { label: "Try again", kind: "primary", onClick: session.retry },
        ]}
      />
    </div>
  )
}
