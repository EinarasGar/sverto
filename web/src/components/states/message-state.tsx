import type { ReactNode } from "react"

import type { OwnProps } from "../own-props"

import { StateActions, type StateAction } from "./state-actions"
import { StateHeadline, type StateHeadingLevel } from "./state-headline"

export type MessageStateProps = OwnProps<"section", "children" | "role"> & {
  headline: ReactNode
  headingLevel?: StateHeadingLevel
  body?: ReactNode
  actions?: readonly StateAction[]
}

function MessageState({
  role,
  headline,
  headingLevel = 2,
  body,
  actions = [],
  ...props
}: MessageStateProps & { role: "alert" | "status" }) {
  return (
    <section {...props} data-slot="message-state" role={role}>
      <StateHeadline level={headingLevel}>{headline}</StateHeadline>
      {body === undefined ? null : <p>{body}</p>}
      <StateActions actions={actions} size="xs" />
    </section>
  )
}

export function ErrorState(props: MessageStateProps) {
  return <MessageState role="alert" data-state="error" {...props} />
}

export function NoticeState(props: MessageStateProps) {
  return <MessageState role="status" data-state="notice" {...props} />
}
