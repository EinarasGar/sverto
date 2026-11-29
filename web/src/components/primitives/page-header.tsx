import type { ReactNode } from "react"
import { renderElement, type RenderProp } from "@ui-sdk/react/primitive"
import { ChevronLeftIcon } from "lucide-react"

import type { OwnProps } from "../own-props"

export function PageHeader({
  back,
  title,
  description,
  actions,
  ...props
}: OwnProps<"header", "title"> & {
  back?: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header {...props} data-slot="page-header">
      <div data-slot="page-header-title">
        {back}
        <h1>{title}</h1>
        {description ? (
          <p data-slot="page-header-description">{description}</p>
        ) : null}
      </div>
      {actions ? <div data-slot="page-header-actions">{actions}</div> : null}
    </header>
  )
}

export function PageHeaderBackLink({
  render,
  children,
  ...props
}: OwnProps<"a"> & {
  render?: RenderProp<object>
}) {
  return renderElement(
    "a",
    {
      ...props,
      "data-slot": "page-header-back",
      children: (
        <>
          <ChevronLeftIcon aria-hidden="true" />
          {children}
        </>
      ),
    },
    render
  )
}
