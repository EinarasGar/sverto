import { useEffect } from "react"

import { getErrorMessage, isAiFeaturesDisabled } from "@/lib/errors"
import { subscribeToApiErrors } from "@/lib/query"
import { toast } from "@/components/primitives/toast"

import { rateLimitSentence } from "./error-copy"

export function ApiErrorToaster() {
  useEffect(
    () =>
      subscribeToApiErrors(({ error, source, context }) => {
        if (source !== "mutation" || isAiFeaturesDisabled(error)) return
        toast.add({
          type: "error",
          priority: "high",
          title: context ?? "That did not save",
          description:
            error.kind === "rateLimited"
              ? rateLimitSentence(error)
              : getErrorMessage(error),
        })
      }),
    []
  )

  return null
}
