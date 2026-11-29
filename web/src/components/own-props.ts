import type { ComponentProps, JSX } from "react"

export type OwnProps<
  Tag extends keyof JSX.IntrinsicElements,
  Omitted extends string = never,
> = Omit<ComponentProps<Tag>, "className" | "style" | Omitted> & {
  "data-slot"?: never
}
