import { countOf, formatDateStamp, formatTimeAgo } from "@/lib/format"
import { STATUS_WORDS, syncedLabel } from "@/components/primitives"

import type { ConnectionStatus } from "./api/connections"

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export function resetLabel(
  resetAt: number | null,
  now: number = Date.now()
): string {
  if (resetAt === null) return "reset time unknown"
  const remaining = resetAt - now
  if (remaining <= 0) return "resetting now"
  if (remaining < HOUR) {
    return `resets in ${countOf(Math.max(1, Math.round(remaining / MINUTE)), "minute")}`
  }
  if (remaining < DAY) {
    return `resets in ${countOf(Math.round(remaining / HOUR), "hour")}`
  }
  return `resets ${formatDateStamp(resetAt, { now: new Date(now) })}`
}

export function lastSyncLabel(
  stamp: number | null,
  now: number = Date.now()
): string {
  return stamp === null
    ? STATUS_WORDS.neverSynced
    : syncedLabel(formatTimeAgo(new Date(stamp), new Date(now)))
}

export function consentLabel(
  expiresAt: number,
  now: number = Date.now()
): string {
  const remaining = expiresAt - now
  const stamp = formatDateStamp(expiresAt, {
    now: new Date(now),
    year: "always",
  })
  if (remaining <= 0) return `expired ${stamp}`
  if (remaining < 14 * DAY) {
    return `expires ${stamp} — ${countOf(Math.max(1, Math.round(remaining / DAY)), "day")} left`
  }
  return `expires ${stamp}`
}

export function connectionStatusLabel(status: ConnectionStatus): string {
  switch (status) {
    case "active":
      return STATUS_WORDS.active
    case "pending_oauth":
      return STATUS_WORDS.pending
    case "paused":
      return STATUS_WORDS.paused
    case "revoked":
      return STATUS_WORDS.revoked
    case "error":
    case "unknown":
      return STATUS_WORDS.needsAttention
  }
}

export function connectionBadgeVariant(
  status: ConnectionStatus
): "secondary" | "outline" | "destructive" {
  if (status === "active") return "secondary"
  return status === "error" || status === "unknown" ? "destructive" : "outline"
}
