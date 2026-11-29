import { retryAfterCopy } from "@/components/layout/error-copy"
import { ErrorState } from "@/components/states"

import type { ErrorPart } from "../api"
import { STREAM_FAILED, TRY_AGAIN } from "../copy"

export function StreamErrorNote({
  error,
  onRetry,
}: {
  error: ErrorPart
  onRetry: () => void
}) {
  const body =
    error.error === null
      ? ""
      : [error.error.message, retryAfterCopy(error.error)]
          .filter((part) => part !== undefined && part !== "")
          .join(" ")

  return (
    <div data-slot="myra-stream-error">
      <ErrorState
        headline={STREAM_FAILED}
        headingLevel={4}
        {...(body === "" ? {} : { body })}
        actions={
          error.retryable ? [{ label: TRY_AGAIN, onClick: onRetry }] : []
        }
      />
    </div>
  )
}
