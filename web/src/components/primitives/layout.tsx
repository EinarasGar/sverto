import type { ReactNode } from "react"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"

import type { OwnProps } from "../own-props"

export type Gap = 0 | 1 | 2 | 3 | 4 | 6 | 8
export type Align = "start" | "center" | "end" | "baseline" | "stretch"
export type Justify = "start" | "center" | "end" | "between"
export type Columns = 2 | 3 | 4

type LayoutProps = OwnProps<"div"> & {
  render?: RenderProp<object>
}

export function Stack({
  gap = 4,
  align,
  render,
  ...props
}: LayoutProps & { gap?: Gap; align?: Align }) {
  return renderElement(
    "div",
    { ...props, "data-slot": "stack", "data-gap": gap, "data-align": align },
    render
  )
}

export function Row({
  gap = 2,
  align = "center",
  justify,
  wrap = false,
  render,
  ...props
}: LayoutProps & {
  gap?: Gap
  align?: Align
  justify?: Justify
  wrap?: boolean
}) {
  return renderElement(
    "div",
    {
      ...props,
      "data-slot": "row",
      "data-gap": gap,
      "data-align": align,
      "data-justify": justify,
      "data-wrap": wrap ? "" : undefined,
    },
    render
  )
}

export function Grid({
  columns = 2,
  gap = 4,
  render,
  ...props
}: LayoutProps & { columns?: Columns; gap?: Gap }) {
  return renderElement(
    "div",
    {
      ...props,
      "data-slot": "grid",
      "data-columns": columns,
      "data-gap": gap,
    },
    render
  )
}

export function Split({
  aside,
  children,
  gap = 6,
  render,
  ...props
}: Omit<LayoutProps, "children"> & {
  aside: ReactNode
  children: ReactNode
  gap?: Gap
}) {
  return renderElement(
    "div",
    {
      ...props,
      "data-slot": "split",
      "data-gap": gap,
      children: (
        <>
          <div data-slot="split-main">{children}</div>
          <div data-slot="split-aside">{aside}</div>
        </>
      ),
    },
    render
  )
}
