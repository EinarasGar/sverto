// The page is built once and read for days, so a commit's age is worked out in the visitor's
// browser. Without this script, and for commits a week old or more, the printed date stays.

const DAY = 86_400_000

export function showCommitAges(list: HTMLElement) {
  const today = Math.floor(Date.now() / DAY)
  for (const time of list.querySelectorAll("time")) {
    const days = today - Math.floor(Date.parse(time.dateTime) / DAY)
    if (days === 0) time.textContent = "Today"
    else if (days === 1) time.textContent = "1 day ago"
    else if (days > 1 && days < 7) time.textContent = `${String(days)} days ago`
  }
}
