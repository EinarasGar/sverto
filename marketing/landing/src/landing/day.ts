const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")

/** `2026-07-08` as `08 Jul 2026`. */
export function formatDay(day: string): string {
  const [year = "", month = "", date = ""] = day.split("-")
  return `${date} ${MONTHS[Number(month) - 1] ?? ""} ${year}`
}

const DAY_LENGTH = 86_400_000

/** The day `count` days after `day`, both written as `2026-07-08`. */
export function addDays(day: string, count: number): string {
  return new Date(Date.parse(day) + count * DAY_LENGTH)
    .toISOString()
    .slice(0, 10)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_LENGTH)
}
