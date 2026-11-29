import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type { UserId } from "@/lib/query"

function storageKey(userId: UserId): string {
  return `sverto.editor.last-accounts.${userId}`
}

function readAll(userId: UserId): Partial<Record<TransactionTypeTag, string>> {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey(userId)) ?? "{}"
    )
    return typeof stored === "object" && stored !== null ? stored : {}
  } catch {
    return {}
  }
}

// Remembered per type: purchases come out of a current account and buys out of a broker,
// so one account for every type would start most forms on the wrong one. Storage can be
// blocked (private windows), and the editor works without it.
export function readLastAccount(
  userId: UserId,
  type: TransactionTypeTag
): string | null {
  const accountId = readAll(userId)[type]
  return typeof accountId === "string" ? accountId : null
}

export function rememberLastAccount(
  userId: UserId,
  type: TransactionTypeTag,
  accountId: string
): void {
  try {
    localStorage.setItem(
      storageKey(userId),
      JSON.stringify({ ...readAll(userId), [type]: accountId })
    )
  } catch {
    return
  }
}
