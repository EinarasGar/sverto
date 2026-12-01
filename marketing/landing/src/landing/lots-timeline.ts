// Plays the lots table through its dates while it is on screen, over and over until the visitor
// pauses it or picks a step: prices and values move between the steps, and a lot is added or
// closed as each step is reached. Without this script the table shows its last day.

import { formatDay } from "./day"
import { formatFigure, type FigureKind } from "./money"

const SEGMENT = 3600
const SEEK = 700
const REWIND = 900
const START_HOLD = 900
const END_HOLD = 2400

function numbers(list: string | undefined): number[] {
  return list ? list.split(" ").map(Number) : []
}

export function playLots(figure: HTMLElement) {
  const stepper = figure.querySelector<HTMLElement>(".steps")
  const toggle = figure.querySelector<HTMLButtonElement>(".steps__play")
  if (!stepper || !toggle) return

  const radios = [...stepper.querySelectorAll<HTMLInputElement>("input")]
  const last = radios.length - 1
  const days = numbers(
    figure.dataset.days
      ?.split(" ")
      .map((day) => Date.parse(day))
      .join(" ")
  )
  const figures = [...figure.querySelectorAll<HTMLElement>("[data-live]")]
    .filter((element) => !element.closest(".fold--spare"))
    .map((element) => ({
      element,
      kind: element.dataset.live as FigureKind | "date",
      from: numbers(element.dataset.from),
      toward: numbers(element.dataset.toward),
    }))
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches

  let wanted = !calm
  let visible = false
  let time = last
  let seek: {
    from: number
    to: number
    started: number
    length: number
  } | null = null
  let holdUntil = 0
  let frame = 0
  let previous = 0
  let shown = -1

  function render(playing: boolean) {
    const index = Math.min(Math.floor(time), last)
    const part = time - index

    for (const { element, kind, from, toward } of figures) {
      const start = (kind === "date" ? days[index] : from[index]) ?? 0
      const end = (kind === "date" ? days[index + 1] : toward[index]) ?? start
      const value = start + (end - start) * part
      const text =
        kind === "date"
          ? formatDay(new Date(value).toISOString().slice(0, 10))
          : formatFigure(kind, value)
      if (element.textContent !== text) element.textContent = text

      // A figure the trade changed outright settles in; one that only kept moving does not.
      const arrived = toward[index - 1]
      if (
        playing &&
        index === shown + 1 &&
        arrived !== undefined &&
        arrived !== from[index]
      ) {
        element.animate([{ opacity: 0, translate: "0 0.3rem" }, {}], {
          duration: 320,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        })
      }
    }

    if (index !== shown) {
      shown = index
      figure.dataset.now = String(index + 1)
      const radio = radios[index]
      if (radio) radio.checked = true
    }
    figure.style.setProperty("--progress", part.toFixed(4))
    figure.toggleAttribute("data-between", part > 0.12)
  }

  function seekTo(to: number, length: number, now: number) {
    seek = { from: time, to, started: now, length }
  }

  function tick(now: number) {
    frame = 0
    const elapsed = Math.min(now - previous, 50)
    previous = now
    let playing = false

    if (seek) {
      const done = seek.length
        ? Math.min((now - seek.started) / seek.length, 1)
        : 1
      time = seek.from + (seek.to - seek.from) * (1 - (1 - done) ** 3)
      if (done === 1) seek = null
    } else if (wanted && visible && now >= holdUntil) {
      if (time >= last) {
        seekTo(0, REWIND, now)
        holdUntil = now + REWIND + START_HOLD
      } else {
        playing = true
        time = Math.min(time + elapsed / SEGMENT, last)
        if (time >= last) holdUntil = now + END_HOLD
      }
    }

    render(playing)
    schedule()
  }

  function schedule() {
    if (!frame && (seek || (wanted && visible))) {
      frame = requestAnimationFrame(tick)
    }
  }

  function setWanted(next: boolean) {
    wanted = next
    figure.toggleAttribute("data-playing", wanted)
    toggle?.setAttribute("aria-label", wanted ? "Pause" : "Play")
  }

  // A click, not a change: the step being played is already the checked one, and picking it
  // must still stop there. Setting `checked` from here raises neither event.
  function pick(event: Event) {
    const picked = radios.indexOf(event.target as HTMLInputElement)
    if (picked < 0) return
    setWanted(false)
    seekTo(picked, calm ? 0 : SEEK, performance.now())
    schedule()
  }
  stepper.addEventListener("click", pick)
  stepper.addEventListener("change", pick)

  toggle.addEventListener("click", () => {
    setWanted(!wanted)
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

  stepper.hidden = false
  setWanted(wanted)
  render(false)
}
