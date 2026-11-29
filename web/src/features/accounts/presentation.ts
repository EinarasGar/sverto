import type { AccountIdentifier } from "@/api"
import { STATUS_WORDS, syncedLabel } from "@/components/primitives"
import type { AccountHoldings } from "@/features/portfolio/api"
import type { AccountClass } from "@/lib/domain/accounts"
import { formatCount, formatDateTimeStamp } from "@/lib/format"

import type { AccountConnector } from "./api"
import { valueInCents } from "./api"

export function accountBalanceLabel(accountClass: AccountClass): string {
  return accountClass === "cash" || accountClass === "liabilities"
    ? "Balance"
    : "Value"
}

export function connectorNote(connector: AccountConnector): string {
  if (connector.status === "revoked") return STATUS_WORDS.revoked
  if (connector.statusWord !== "active") {
    return STATUS_WORDS[connector.statusWord]
  }
  if (connector.lastSyncAt === null) return STATUS_WORDS.neverSynced
  return syncedLabel(formatDateTimeStamp(connector.lastSyncAt))
}

export interface ConnectorProblem {
  readonly label: string
  readonly blocking: boolean
  // Milliseconds; how far the last successful sync got, so the row can say how stale it is.
  readonly syncedThrough: number | null
}

// The index only mentions a connection when it needs the user; a healthy sync says nothing.
// Blocking means new transactions stop arriving until the user acts.
export function connectorProblem(
  connector: AccountConnector
): ConnectorProblem | null {
  const { syncedThrough } = connector
  if (connector.status === "revoked") {
    return { label: STATUS_WORDS.revoked, blocking: true, syncedThrough }
  }
  if (connector.lastSyncFailed) {
    return { label: "Sync failed", blocking: true, syncedThrough }
  }
  if (connector.statusWord !== "active") {
    return {
      label: STATUS_WORDS[connector.statusWord],
      blocking: connector.statusWord === "needsAttention",
      syncedThrough,
    }
  }
  if (connector.lastSyncAt === null) {
    return { label: STATUS_WORDS.neverSynced, blocking: false, syncedThrough }
  }
  return null
}

export function maskIdentifier(identifier: AccountIdentifier): string {
  const value = identifier.value.trim()
  if (identifier.kind === "card_last4" || value.length <= 4) {
    return `•••• ${value}`
  }
  return `•••• ${value.slice(-4)}`
}

export function ratelessNotice(count: number, baseCurrency: string): string {
  return count === 1
    ? `1 holding has no exchange rate to ${baseCurrency} and is not counted.`
    : `${formatCount(count)} holdings have no exchange rate to ${baseCurrency} and are not counted.`
}

// No holdings is a real zero, not an unknown: the holdings call drops zero balances, so an
// account that was emptied has none. Only a sum with no priced holding at all is unknown.
export function valuedSum(
  value: number,
  holdingCount: number,
  ratelessCount: number
): number | null {
  return holdingCount > 0 && ratelessCount === holdingCount ? null : value
}

export function holdingsBalance(
  entry: AccountHoldings | undefined
): number | null {
  const holdings = entry?.holdings ?? []
  return valuedSum(
    valueInCents(holdings),
    holdings.length,
    entry?.ratelessCount ?? 0
  )
}
