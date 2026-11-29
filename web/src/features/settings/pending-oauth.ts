const PENDING_OAUTH_KEY = "sverto.pendingOauth"

interface PendingOauth {
  connectionId: string
  sessionId: string
  state: string
}

export function stashPendingOauth(pending: PendingOauth): void {
  localStorage.setItem(PENDING_OAUTH_KEY, JSON.stringify(pending))
}

export function takePendingOauth(state: string): PendingOauth | null {
  const raw = localStorage.getItem(PENDING_OAUTH_KEY)
  if (raw === null) return null
  localStorage.removeItem(PENDING_OAUTH_KEY)
  try {
    const parsed = JSON.parse(raw) as PendingOauth
    return parsed.state === state ? parsed : null
  } catch {
    return null
  }
}
