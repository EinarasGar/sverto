import type { ReactNode } from "react"

import type { OwnProps } from "../own-props"

import { StateActions, type StateAction } from "./state-actions"
import { StateHeadline, type StateHeadingLevel } from "./state-headline"

export function EmptyState({
  headline,
  headingLevel = 2,
  body,
  actions = [],
  ...props
}: OwnProps<"section", "children"> & {
  headline: ReactNode
  headingLevel?: StateHeadingLevel
  body?: ReactNode
  actions?: readonly StateAction[]
}) {
  return (
    <section {...props} data-slot="empty-state">
      <StateHeadline level={headingLevel}>{headline}</StateHeadline>
      {body === undefined ? null : <p>{body}</p>}
      <StateActions actions={actions} />
    </section>
  )
}
