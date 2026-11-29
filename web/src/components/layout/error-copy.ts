import { specificErrorMessage, type NormalizedError } from "@/lib/errors"
import {
  countOf,
  formatDateStamp,
  formatDateTimeStamp,
  formatTimeStamp,
  toDate,
  type DateStampOptions,
} from "@/lib/format"

export function retryAfterCopy(
  error: NormalizedError,
  options: DateStampOptions = {}
): string | undefined {
  if (error.kind !== "rateLimited") return undefined
  if (typeof error.retryAfterSeconds === "number") {
    const seconds = Math.max(1, Math.round(error.retryAfterSeconds))
    if (seconds < 60) return `Try again in ${countOf(seconds, "second")}.`
    return `Try again in ${countOf(Math.ceil(seconds / 60), "minute")}.`
  }
  const resetAt = toDate(error.resetAt)
  if (!resetAt) return undefined
  const now = options.now ?? new Date()
  const stamp: DateStampOptions = { ...options, now }
  const sameDay =
    formatDateStamp(resetAt, { ...stamp, year: "always" }) ===
    formatDateStamp(now, { ...stamp, year: "always" })
  if (sameDay) return `Try again after ${formatTimeStamp(resetAt, options)}.`
  return `Try again after ${formatDateTimeStamp(resetAt, stamp)}.`
}

export function rateLimitSentence(error: NormalizedError): string {
  return `${specificErrorMessage(error) ?? "Too many requests at once."} ${retryAfterCopy(error) ?? "Wait a moment."}`
}
