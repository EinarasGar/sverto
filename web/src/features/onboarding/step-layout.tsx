import { use, useEffect, useRef, type ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"

import { Row, Stack } from "@/components/primitives"

import { StepMovedContext } from "./steps"

export function StepFrame({
  title,
  onBack,
  busy,
  actions,
  children,
}: {
  title: string
  onBack?: (() => void) | undefined
  busy: boolean
  actions: ReactNode
  children?: ReactNode
}) {
  const moved = use(StepMovedContext)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (moved) titleRef.current?.focus()
  }, [moved])

  return (
    <Stack
      gap={6}
      render={
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
          }}
        />
      }
    >
      <h1 ref={titleRef} tabIndex={-1}>
        {title}
      </h1>
      {children}
      <Row wrap>
        {onBack === undefined ? null : (
          <Button disabled={busy} focusableWhenDisabled onClick={onBack}>
            Back
          </Button>
        )}
        {actions}
      </Row>
    </Stack>
  )
}
