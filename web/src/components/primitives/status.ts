export const STATUS_WORDS = {
  active: "Active",
  pending: "Pending",
  needsAttention: "Needs attention",
  paused: "Paused",
  revoked: "Revoked",
  neverSynced: "Never synced",
  notLinked: "Not linked",
  unreviewed: "Unreviewed",
} as const

export type StatusWord = keyof typeof STATUS_WORDS

export function syncedLabel(stamp: string): string {
  return `Synced ${stamp}`
}
