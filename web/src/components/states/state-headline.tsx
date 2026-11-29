import type { ReactNode } from "react"

export type StateHeadingLevel = 2 | 3 | 4 | "none"

export function StateHeadline({
  level,
  children,
}: {
  level: StateHeadingLevel
  children: ReactNode
}) {
  if (level === "none") return <p>{children}</p>
  const Heading = `h${level}` as const
  return <Heading>{children}</Heading>
}
