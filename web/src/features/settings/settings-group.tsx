import { useId, type ReactNode } from "react"

export function SettingsGroup({
  title,
  note,
  action,
  children,
}: {
  title: string
  note?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <section data-slot="settings-group" aria-labelledby={headingId}>
      <div data-slot="settings-group-header">
        <h2 id={headingId}>{title}</h2>
        {note ? <p data-slot="settings-group-note">{note}</p> : null}
        {action ? <div data-slot="settings-group-action">{action}</div> : null}
      </div>
      {children}
    </section>
  )
}
