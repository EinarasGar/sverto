import type { ReactNode } from "react"

import type { OwnProps } from "../own-props"

export interface DescriptionItem {
  id: string
  term: ReactNode
  details: ReactNode
}

export function DescriptionList({
  items,
  ...props
}: OwnProps<"dl", "children"> & {
  items: readonly DescriptionItem[]
}) {
  return (
    <dl {...props} data-slot="description-list">
      {items.map((item) => (
        <div key={item.id} data-slot="description-item">
          <dt>{item.term}</dt>
          <dd>{item.details}</dd>
        </div>
      ))}
    </dl>
  )
}
