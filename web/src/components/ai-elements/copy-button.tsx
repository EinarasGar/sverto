import { Button } from "@ui-sdk/react/button"
import { CheckIcon, CopyIcon } from "lucide-react"

import { useCopyToClipboard } from "./use-copy-to-clipboard"

export interface CopyButtonProps {
  value: string | (() => string)
  label: string
  iconOnly?: boolean
}

export function CopyButton({
  value,
  label,
  iconOnly = false,
}: CopyButtonProps) {
  const { state, copy } = useCopyToClipboard()
  const text =
    state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label

  return (
    <Button
      data-variant="ghost"
      data-size={iconOnly ? "icon-sm" : "sm"}
      {...(iconOnly ? { "aria-label": text, title: text } : {})}
      onClick={() => {
        void copy(typeof value === "function" ? value() : value)
      }}
    >
      {state === "copied" ? (
        <CheckIcon data-icon="inline-start" aria-hidden="true" />
      ) : (
        <CopyIcon data-icon="inline-start" aria-hidden="true" />
      )}
      {iconOnly ? null : text}
    </Button>
  )
}
