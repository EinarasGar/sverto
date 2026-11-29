import { toFormErrors } from "@/lib/errors"
import { firstInvalidControl } from "@/features/transactions/editor/focus"

export type FieldIssues = Partial<Record<string, string>>

export function zodIssues(error: {
  issues: readonly { path: readonly PropertyKey[]; message: string }[]
}): FieldIssues {
  const issues: FieldIssues = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "")
    if (key !== "" && issues[key] === undefined) issues[key] = issue.message
  }
  return issues
}

export function serverIssues(error: unknown): FieldIssues {
  const issues: FieldIssues = {}
  for (const [field, messages] of Object.entries(
    toFormErrors(error).fieldErrors
  )) {
    const key = field.split(".")[0] ?? field
    if (issues[key] === undefined) issues[key] = messages[0]
  }
  return issues
}

// The Field marks its control invalid, and re-enables a control disabled while the
// request ran, on the render after the issues are set.
export function focusFirstInvalid(
  form: HTMLFormElement | null,
  fallbackName?: string
): void {
  requestAnimationFrame(() => {
    const target =
      firstInvalidControl(form) ??
      (fallbackName === undefined
        ? null
        : form?.elements.namedItem(fallbackName))
    if (target instanceof HTMLElement) target.focus()
  })
}
