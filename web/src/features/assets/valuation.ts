import { isSameDay, isToday } from "date-fns"

import type { RatePoint, Valuation } from "./api"

// A pension fund can carry a valuation a day, so the table pages rather than unrolls.
export const VALUATION_ROWS_PER_FOLD = 25

export function toValuations(rates: readonly RatePoint[]): Valuation[] {
  return rates
    .map((point) => ({ date: point.date.getTime() / 1000, value: point.rate }))
    .sort((a, b) => b.date - a.date)
}

// Creating a property stores today's value at the moment of creation, so a value entered
// for today at midnight would sort before it and never become the latest. An edit that keeps
// the day keeps the original time, so changing only the amount does not move the valuation.
export function valuedAt(
  daySeconds: number,
  now: Date,
  original: Valuation | null
): number {
  const day = new Date(daySeconds * 1000)
  if (original !== null && isSameDay(day, new Date(original.date * 1000))) {
    return original.date
  }
  return isToday(day) ? Math.floor(now.getTime() / 1000) : daySeconds
}

// The move since the valuation before it, as a ratio.
export function changeSince(
  valuation: Valuation,
  previous: Valuation | undefined
): number | null {
  if (previous === undefined || previous.value === 0) return null
  return (valuation.value - previous.value) / Math.abs(previous.value)
}
