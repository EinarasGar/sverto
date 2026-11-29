import type { ComponentProps, ReactNode } from "react"

export function Wrap(props: ComponentProps<"div">) {
  return <div {...props} className={`wrap ${props.className ?? ""}`.trim()} />
}

export function Mark() {
  return (
    <svg
      className="mark"
      viewBox="80 80 352 352"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="30"
    >
      <circle cx="256" cy="256" r="146" />
      <line x1="104" y1="334" x2="408" y2="178" strokeLinecap="round" />
      <circle cx="256" cy="256" r="28" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** The stepper's button: the stylesheet shows the half that fits whether the figure is playing. */
export function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path className="steps__pause" d="M4 3h3v10H4zM9 3h3v10H9z" />
      <path className="steps__go" d="M5 2.5v11L13.5 8z" />
    </svg>
  )
}

export function Arrow({
  direction = "right",
}: {
  direction?: "right" | "out"
}) {
  return (
    <svg
      className="arrow"
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {direction === "right" ? (
        <path d="M2.5 8h11M9.5 4l4 4-4 4" />
      ) : (
        <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
      )}
    </svg>
  )
}

export function ThemeToggle({ labelled = false }: { labelled?: boolean }) {
  return (
    <button
      type="button"
      className="theme"
      data-theme-toggle
      aria-label="Switch theme"
      hidden
    >
      {labelled ? <span data-theme-label>Switch theme</span> : null}
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <circle cx="8" cy="8" r="5.7" />
        <path d="M8 2.3a5.7 5.7 0 0 1 0 11.4z" fill="currentColor" />
      </svg>
    </button>
  )
}

interface LinkProps extends ComponentProps<"a"> {
  external?: boolean
}

function outbound(external: boolean | undefined) {
  return external ? { target: "_blank", rel: "noopener" } : {}
}

export function ButtonLink({
  external,
  tone = "primary",
  ...props
}: LinkProps & { tone?: "primary" | "outline" }) {
  return (
    <a
      {...props}
      {...outbound(external)}
      className="button"
      data-tone={tone === "primary" ? undefined : tone}
    />
  )
}

export function ArrowLink({ external, children, ...props }: LinkProps) {
  return (
    <a {...props} {...outbound(external)} className="arrow-link">
      {children}
      <Arrow direction={external ? "out" : "right"} />
    </a>
  )
}

export function Stop({
  id,
  title,
  children,
}: {
  id: string
  title: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="part">
      <Wrap className="doc">
        <h2>{title}</h2>
        {children}
      </Wrap>
    </section>
  )
}
