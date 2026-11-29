import { useId, type ReactNode } from "react"

import type { OwnProps } from "../own-props"

export function Section({
  title,
  description,
  actions,
  children,
  ...props
}: OwnProps<"section", "title"> & {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  const headingId = useId()
  return (
    <section {...props} data-slot="section" aria-labelledby={headingId}>
      <div data-slot="section-header">
        <h2 id={headingId}>{title}</h2>
        {description ? (
          <p data-slot="section-description">{description}</p>
        ) : null}
        {actions ? <div data-slot="section-actions">{actions}</div> : null}
      </div>
      {children}
    </section>
  )
}
