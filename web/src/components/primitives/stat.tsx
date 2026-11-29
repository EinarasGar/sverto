import type { ReactNode } from "react"

import type { OwnProps } from "../own-props"

export function StatList({ children, ...props }: OwnProps<"dl">) {
  return (
    <dl {...props} data-slot="stat-list">
      {children}
    </dl>
  )
}

export function Stat({
  label,
  children,
  detail,
  ...props
}: OwnProps<"div"> & {
  label: ReactNode
  detail?: ReactNode
}) {
  return (
    <div {...props} data-slot="stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
      {detail === undefined ? null : <dd data-slot="stat-detail">{detail}</dd>}
    </div>
  )
}
