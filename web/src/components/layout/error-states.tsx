import type { ReactElement } from "react"
import { Button } from "@ui-sdk/react/button"
import { useNavigate } from "@tanstack/react-router"

import {
  normalizeError,
  specificErrorMessage,
  type NormalizedError,
} from "@/lib/errors"
import { ErrorState, NoticeState, type StateAction } from "@/components/states"

import { rateLimitSentence, retryAfterCopy } from "./error-copy"

export function ErrorStateFor({
  error,
  onRetry,
}: {
  error: unknown
  onRetry?: () => void
}): ReactElement {
  const navigate = useNavigate()
  const normalized = normalizeError(error)
  const specific = specificErrorMessage(normalized)
  const actions: StateAction[] = onRetry
    ? [{ label: "Try again", kind: "primary", onClick: onRetry }]
    : []

  if (normalized.kind === "network") {
    if (normalized.reason === "timeout") {
      return (
        <NoticeState
          data-state="waiting"
          actions={actions}
          headline="Sverto is taking too long"
        />
      )
    }
    return (
      <NoticeState
        data-state="offline"
        actions={actions}
        headline="Sverto could not be reached"
        body="Check your connection."
      />
    )
  }

  if (normalized.kind === "rateLimited") {
    return (
      <NoticeState
        data-state="waiting"
        actions={actions}
        headline={
          normalized.source === "ai"
            ? "Myra needs a moment"
            : "Too many attempts at once"
        }
        body={rateLimitCopy(normalized)}
      />
    )
  }

  if (normalized.kind === "serverError") {
    if (normalized.transient) {
      return (
        <NoticeState
          data-state="degraded"
          actions={actions}
          headline="Sverto is having trouble"
        />
      )
    }
    return (
      <ErrorState
        actions={actions}
        headline="Sverto ran into a problem"
        body={specific}
      />
    )
  }

  if (normalized.kind === "unauthorized") {
    return (
      <ErrorState
        headline="Your session ended"
        body="Sign in again to carry on."
        actions={[
          {
            label: "Sign in",
            kind: "primary",
            onClick: () => {
              void navigate({ to: "/login" })
            },
          },
        ]}
      />
    )
  }

  if (normalized.kind === "forbidden") {
    return (
      <ErrorState
        actions={actions}
        headline="You do not have access to this"
        body={specific}
      />
    )
  }

  if (normalized.kind === "notFound") {
    return <ErrorState headline={specific ?? "Not found"} />
  }

  return (
    <ErrorState
      actions={actions}
      headline="This did not load"
      body={specific}
    />
  )
}

function rateLimitCopy(error: NormalizedError): string | undefined {
  const parts = [specificErrorMessage(error), retryAfterCopy(error)].filter(
    (part) => part !== undefined
  )
  return parts.length === 0 ? undefined : parts.join(" ")
}

export function RateLimitBanner({
  error,
  onRetry,
}: {
  error: unknown
  onRetry?: () => void
}) {
  const normalized = normalizeError(error)
  if (normalized.kind !== "rateLimited") return null

  return (
    <div data-slot="rate-limit-banner" role="status" data-state="rate-limited">
      <p>{rateLimitSentence(normalized)}</p>
      {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
    </div>
  )
}
