import { normalizeError, type NormalizedError } from "@/lib/errors"
import { retryAfterCopy } from "@/components/layout/error-copy"

type AuthEndpoint = "sign-in" | "sign-up"

const UNAVAILABLE: Record<AuthEndpoint, string> = {
  "sign-in": "Password sign-in is not available on this server.",
  "sign-up": "New accounts cannot be created on this server.",
}

const FAILED: Record<AuthEndpoint, string> = {
  "sign-in": "Sverto could not sign you in.",
  "sign-up": "The Sverto account could not be created.",
}

function failureMessage(
  error: NormalizedError,
  endpoint: AuthEndpoint
): string | null {
  switch (error.kind) {
    case "unauthorized":
      return "That username and password do not match."
    case "notFound":
      return UNAVAILABLE[endpoint]
    case "network":
      return "Sverto could not be reached. Check your connection and try again."
    case "validation":
    case "canceled":
      return null
    default:
      return `${FAILED[endpoint]} ${retryAfterCopy(error) ?? "Try again."}`
  }
}

export function AuthMessages({
  messages,
  error,
  endpoint,
}: {
  messages: readonly string[]
  error: unknown
  endpoint: AuthEndpoint
}) {
  const failure =
    error === null ? null : failureMessage(normalizeError(error), endpoint)
  const shown = failure === null ? messages : [...messages, failure]

  return shown.length === 0 ? null : (
    <p role="alert" data-slot="auth-message">
      {shown.join(" ")}
    </p>
  )
}
