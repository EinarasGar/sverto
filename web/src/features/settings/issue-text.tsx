import { FieldError } from "@ui-sdk/react/field"

export function IssueText({ message }: { message: string | undefined }) {
  return message === undefined ? null : <FieldError match>{message}</FieldError>
}
