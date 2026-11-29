// Plays the Myra chat through its scenes once, the first time it is on screen. The stylesheet
// plays a scene from the moment it is shown; this gives each scene its time, then shows the next,
// fills the stepper's line, and stops on the last scene. Without this script the chat shows a
// finished scene and the stepper still switches between them.

export function playChat(figure: HTMLElement) {
  const stepper = figure.querySelector<HTMLElement>(".steps")
  const toggle = figure.querySelector<HTMLButtonElement>(".steps__play")
  if (!stepper || !toggle) return

  const radios = [...stepper.querySelectorAll<HTMLInputElement>("input")]
  const lengths = (figure.dataset.lengths ?? "").split(" ").map(Number)

  let wanted = !matchMedia("(prefers-reduced-motion: reduce)").matches
  let visible = false
  let started = 0
  let frame = 0
  let ended = false

  // The stylesheet's animations start when `data-live` arrives, so taking it away and
  // putting it back plays the scene from its first moment.
  function replay(now: number) {
    figure.removeAttribute("data-live")
    void figure.offsetWidth
    figure.setAttribute("data-live", "")
    started = now
  }

  function tick(now: number) {
    frame = 0
    if (!wanted || !visible) return

    const index = radios.findIndex((radio) => radio.checked)
    const done = Math.min((now - started) / (lengths[index] ?? 1), 1)
    figure.style.setProperty("--progress", done.toFixed(4))
    if (done === 1) {
      const next = radios[index + 1]
      if (!next) {
        ended = true
        setWanted(false)
        return
      }
      next.checked = true
      started = now
    }
    schedule()
  }

  function schedule() {
    if (!frame && wanted && visible) frame = requestAnimationFrame(tick)
  }

  function setWanted(next: boolean) {
    wanted = next
    figure.toggleAttribute("data-playing", wanted)
    toggle?.setAttribute("aria-label", wanted ? "Pause" : "Play")
    if (!wanted) figure.style.setProperty("--progress", "0")
  }

  // Setting `checked` from here raises no click, so this only hears the visitor. A click, not
  // a change, because picking the scene already on screen should hold it there too.
  stepper.addEventListener("click", (event) => {
    if (!(event.target instanceof HTMLInputElement)) return
    ended = false
    setWanted(false)
  })

  toggle.addEventListener("click", () => {
    setWanted(!wanted)
    if (wanted) {
      if (ended && radios[0]) radios[0].checked = true
      ended = false
      replay(performance.now())
    }
    schedule()
  })

  new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      if (visible && wanted) replay(performance.now())
      schedule()
    },
    { threshold: 0.35 }
  ).observe(figure)

  toggle.hidden = false
  setWanted(wanted)
}
