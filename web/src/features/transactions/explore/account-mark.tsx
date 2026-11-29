import { Avatar, AvatarFallback } from "@ui-sdk/react/avatar"

import type { AccountRef } from "@/lib/domain/refs"
import { accountLabel } from "@/lib/domain/refs"

const TONES = 6

// The same account always takes the same colour, so the eye can follow one account down
// the column without reading its name.
function toneOf(seed: string): number {
  let hash = 0x811c9dc5
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash % TONES
}

function monogram(label: string): string {
  const words = label
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter((word) => word !== "")
  const first = words[0]
  if (first === undefined) return "?"
  if (words.length === 1) return first.slice(0, 2).toUpperCase()
  return `${first.charAt(0)}${(words[1] ?? "").charAt(0)}`.toUpperCase()
}

export function AccountMark({ account }: { account: AccountRef }) {
  return (
    <Avatar data-size="sm" data-tone={toneOf(account.accountId)} aria-hidden>
      <AvatarFallback>{monogram(accountLabel(account))}</AvatarFallback>
    </Avatar>
  )
}
