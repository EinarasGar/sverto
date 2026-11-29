import { capitalise } from "./api/values"

export const MYRA_TITLE = "Myra"

export const NEW_CHAT = "New chat"

export const CHATS = "Chats"

export const UNTITLED_CHAT = "Untitled chat"

export const NO_CHATS = "No chats yet"

export const LOADING_CHATS = "Loading chats"

export const CHATS_FAILED = "Chats could not be loaded"

export const TRY_AGAIN = "Try again"

export const LOADING_CHAT = "Loading chat"

export const CHAT_FAILED = "This chat could not be loaded"

export const EMPTY_HEADLINE = "Ask Myra about your money"

export const EMPTY_BODY =
  "Myra reads your ledger to answer, and asks before it records anything."

export const SUGGESTIONS: readonly string[] = [
  "What did I spend last month?",
  "What are my largest holdings?",
  "How has my net worth moved this year?",
]

export const TRANSCRIPT_LABEL = "Chat with Myra"

export const JUMP_TO_LATEST = "Jump to latest"

export const YOU = "You"

export const MYRA_ANSWERING = "Myra is answering"

export const COPY_ANSWER = "Copy answer"

export const THINKING = "Thinking…"

export const THOUGHT_PROCESS = "Thought process"

export const WORK_PARAMETERS = "Parameters"

export const WORK_RESULT = "Result"

export const WORK_RUNNING = "Running…"

export const WORK_NO_RESULT = "No result"

export function workLineLabel(summary: {
  readonly label: string
  readonly steps: number
  readonly running: boolean
  readonly unfinished: number
}): string {
  if (summary.running) return `Running ${summary.label}…`
  if (summary.unfinished === 0) return `Ran ${summary.label}`
  if (summary.steps === 1) {
    return `${capitalise(summary.label)} did not finish`
  }
  return `Ran ${summary.label}, ${String(summary.unfinished)} did not finish`
}

export const APPROVE = "Approve"

export const DENY = "Deny"

export const APPROVE_ALL = (count: number) => `Approve all ${String(count)}`

export const APPROVAL_NOTE = "Nothing is written until you approve."

export const APPROVED = "Approved"

export const DENIED = "Denied"

export const STREAM_FAILED = "This answer did not finish."

export const MESSAGE_LABEL = "Message"

export const COMPOSER_PLACEHOLDER = "Ask about your money…"

export const SEND = "Send"

export const STOP = "Stop"

export const ATTACHMENTS_LABEL = "Attachments"

export const REMOVE_ATTACHMENT = (name: string) => `Remove ${name}`

export const RETRY_ATTACHMENT = (name: string) => `Retry ${name}`

export const ATTACHMENT_FALLBACK = "Attachment"

export const DELETE_CHAT = "Delete chat"

export const DELETE_CHAT_NAMED = (title: string) => `Delete ${title}`

export const DELETE_CHAT_TITLE = (title: string) => `Delete “${title}”?`

export const DELETE_CHAT_BODY =
  "The chat and its messages are removed. Transactions Myra recorded stay in your ledger."
