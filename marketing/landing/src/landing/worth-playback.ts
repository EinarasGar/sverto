// Plays the ledger beside its net worth line while it is on screen, over and over until the
// visitor pauses it: days pass, an entry lands in the list and the line takes that day's value.
// Without this script the figure shows the whole ledger and the whole line.

import { addDays, formatDay } from "./day"
import { formatMoney, money } from "./money"

const DAY = 85
const LANDING = 750
const REWIND = 900
const START_HOLD = 900
const END_HOLD = 2400

export function playWorth(figure: HTMLElement) {
  const toggle = figure.querySelector<HTMLButtonElement>(".steps__play")
  const amount = figure.querySelector<HTMLElement>("[data-worth]")
  const date = figure.querySelector<HTMLElement>("[data-date]")
  const plot = figure.querySelector<HTMLElement>(".worth__plot")
  if (!toggle || !amount || !date || !plot) return

  const series = (figure.dataset.series ?? "").split(" ").map(Number)
  const lastDay = series.length - 1
  const low = Number(figure.dataset.low)
  const high = Number(figure.dataset.high)
  const opened = figure.dataset.opened ?? ""

  const entries = [...figure.querySelectorAll<HTMLElement>(".worth__entry")]
  const dots = [...figure.querySelectorAll<HTMLElement>(".worth__dot")]
  const entryDays = entries.map((entry) => Number(entry.dataset.day))

  // `ends[day]` is when the line reaches that day. A day with an entry takes longer, so the
  // entry can be read as it lands.
  const ends: number[] = []
  for (let day = 0; day <= lastDay; day += 1) {
    const length = entryDays.includes(day) ? LANDING : DAY
    ends.push((ends[day - 1] ?? 0) + length)
  }
  const total = ends[lastDay] ?? 0
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches

  let wanted = !calm
  let visible = false
  let clock = total
  let rewinding: number | null = null
  let holdUntil = 0
  let frame = 0
  let previous = 0

  /** Where the line has got to, in days. It is -1 before the first entry is recorded. */
  function reached(): number {
    const day = ends.findIndex((end) => clock < end)
    if (day < 0) return lastDay
    const began = ends[day - 1] ?? 0
    return day - 1 + (clock - began) / ((ends[day] ?? 0) - began)
  }

  function render(at: number) {
    const day = Math.max(Math.floor(at), 0)
    const value =
      at <= 0
        ? (at + 1) * (series[0] ?? 0)
        : (series[day] ?? 0) +
          ((series[day + 1] ?? series[day] ?? 0) - (series[day] ?? 0)) *
            (at - day)

    // The line may pass between two days. The printed amount may not: it is always the net
    // worth of the day printed beside it, and nothing before the first entry is recorded.
    const dated = Math.max(Math.ceil(at), 0)
    const text = formatMoney(money(at <= -1 ? 0 : (series[dated] ?? 0)))
    if (amount && amount.textContent !== text) amount.textContent = text
    const today = formatDay(addDays(opened, dated))
    if (date && date.textContent !== today) date.textContent = today

    plot?.style.setProperty("--at", (Math.max(at, 0) / lastDay).toFixed(4))
    plot?.style.setProperty(
      "--level",
      Math.min(Math.max((high - value) / (high - low), 0), 1).toFixed(4)
    )
    plot?.toggleAttribute("data-empty", at <= -1)

    entries.forEach((entry, index) => {
      const landsOn = entryDays[index] ?? 0
      entry.toggleAttribute("data-ahead", at <= landsOn - 1)
      dots[index]?.toggleAttribute("data-ahead", at < landsOn)
    })
  }

  function tick(now: number) {
    frame = 0
    const elapsed = Math.min(now - previous, 50)
    previous = now
    let at: number

    if (rewinding !== null) {
      const done = Math.min((now - rewinding) / REWIND, 1)
      at = lastDay - (lastDay + 1) * (1 - (1 - done) ** 3)
      if (done === 1) {
        rewinding = null
        clock = 0
      }
    } else {
      if (wanted && visible && now >= holdUntil) {
        if (clock >= total) {
          rewinding = now
          holdUntil = now + REWIND + START_HOLD
        } else {
          clock = Math.min(clock + elapsed, total)
          if (clock >= total) holdUntil = now + END_HOLD
        }
      }
      at = reached()
    }

    render(at)
    schedule()
  }

  function schedule() {
    if (!frame && (rewinding !== null || (wanted && visible))) {
      frame = requestAnimationFrame(tick)
    }
  }

  function setWanted(next: boolean) {
    wanted = next
    figure.toggleAttribute("data-playing", wanted)
    toggle?.setAttribute("aria-label", wanted ? "Pause" : "Play")
  }

  toggle.addEventListener("click", () => {
    setWanted(!wanted)
    // Paused on the way back to the start, the figure would be left empty.
    if (!wanted && rewinding !== null) {
      rewinding = null
      clock = total
      render(lastDay)
    }
    holdUntil = 0
    schedule()
  })

  new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      if (visible)
        holdUntil = Math.max(holdUntil, performance.now() + START_HOLD)
      schedule()
    },
    { threshold: 0.35 }
  ).observe(figure)

  toggle.hidden = false
  setWanted(wanted)
  render(reached())
}
