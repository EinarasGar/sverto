const ROWS = 5
const COMMITS_ENDPOINT = `https://api.github.com/repos/EinarasGar/sverto/commits?per_page=${String(ROWS)}`

export interface Commit {
  readonly sha: string
  readonly subject: string
  readonly date: Date
}

interface RawCommit {
  sha?: unknown
  commit?: { message?: unknown; author?: { date?: unknown } }
}

export function toCommits(payload: unknown): Commit[] {
  if (!Array.isArray(payload)) return []
  const commits: Commit[] = []
  for (const raw of payload as RawCommit[]) {
    const sha = raw.sha
    const message = raw.commit?.message
    const date = raw.commit?.author?.date
    if (typeof sha !== "string") continue
    if (typeof message !== "string") continue
    if (typeof date !== "string") continue
    const when = new Date(date)
    if (Number.isNaN(when.getTime())) continue
    commits.push({
      sha: sha.slice(0, 7),
      subject: message.split("\n")[0] ?? "",
      date: when,
    })
  }
  return commits.slice(0, ROWS)
}

let cached: Promise<Commit[]> | undefined

// Fetched once per build, so the page ships no client code for the list. A build
// with no network, or one that GitHub rate-limits, renders the page without it.
export function latestCommits(): Promise<Commit[]> {
  cached ??= fetch(COMMITS_ENDPOINT, {
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(5000),
  })
    .then((response) => (response.ok ? response.json() : []))
    .then(toCommits)
    .catch(() => [])
  return cached
}
