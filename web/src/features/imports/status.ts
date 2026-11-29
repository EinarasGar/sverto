import type {
  IdentifiableStagedTransaction,
  ImportFileSource,
  ImportItemKind,
  ImportItemVerb,
  ImportSessionStatus,
} from "@/api"
import { formatTimeStamp } from "@/lib/format"

interface SessionStatusCopy {
  readonly label: string
}

export const SESSION_STATUS_COPY: Record<
  ImportSessionStatus,
  SessionStatusCopy
> = {
  collecting: { label: "Waiting for files" },
  parsing: { label: "Reading files" },
  needs_input: { label: "Needs your input" },
  reconciling: { label: "Categorising" },
  proposal_ready: { label: "Ready to review" },
  completed: { label: "Completed" },
}

// An import that is waiting on the person, not on the server.
export function waitsOnYou(status: ImportSessionStatus): boolean {
  return status === "needs_input" || status === "proposal_ready"
}

export function isFinished(status: ImportSessionStatus): boolean {
  return status === "completed"
}

export function acceptsFiles(status: ImportSessionStatus): boolean {
  return !isFinished(status)
}

export interface OpenInput {
  readonly questions: boolean
  readonly failedFiles: boolean
}

function openInputClauses(input: OpenInput): string | null {
  const clauses = [
    input.questions ? "answer the questions" : null,
    input.failedFiles
      ? "retry or remove the files that could not be read"
      : null,
  ].filter((clause) => clause !== null)
  return clauses.length === 0 ? null : clauses.join(", and ")
}

const APPLY_BLOCKERS: Partial<Record<ImportSessionStatus, string>> = {
  collecting: "Add files first.",
  parsing: "Wait until every file is read.",
  reconciling: "Wait until the transactions are categorised.",
}

export function applyBlocker(
  status: ImportSessionStatus,
  input: OpenInput
): string | undefined {
  if (status !== "needs_input") return APPLY_BLOCKERS[status]
  const clauses = openInputClauses(input)
  return clauses === null
    ? "Needs your input."
    : `${clauses.charAt(0).toUpperCase()}${clauses.slice(1)}.`
}

export function fileStatusLabel(file: ImportFileSource): string {
  if (file.paused_until !== null && file.paused_until !== undefined) {
    return `Paused until ${formatTimeStamp(file.paused_until)}`
  }
  switch (file.status) {
    case "pending":
      return "Waiting to be read"
    case "processing":
      return "Reading"
    case "parsed":
      return "Read"
    case "failed":
      return "Could not be read"
  }
}

export const KIND_LABEL: Record<ImportItemKind, string | null> = {
  movement: null,
  starting_balance: "Starting balance",
  joined_transfer: "Joined transfer",
  adjustment: "Adjustment",
}

export const VERB_LABEL: Record<ImportItemVerb, string> = {
  add: "To add",
  amend: "To correct",
  delete: "To delete",
  skip: "Skipped",
}

export interface SourceCopy {
  readonly reconciling: string
  readonly deleted: string | null
  readonly notListed: string
  readonly mayBookLater: string
  readonly balancesMatch: string
  readonly balancesOff: string
}

export const FILE_SOURCE_COPY: SourceCopy = {
  reconciling: "Comparing the files with your ledger.",
  deleted: "Its uploaded files are deleted too.",
  notListed: "In your ledger, not on this statement",
  mayBookLater: "May be on the next statement",
  balancesMatch: "Balances match the statements.",
  balancesOff: "will not match the statements' balances.",
}

export const BANK_SOURCE_COPY: SourceCopy = {
  reconciling: "Comparing your bank's transactions with your ledger.",
  deleted: null,
  notListed: "In your ledger, not in your bank's transactions",
  mayBookLater: "May not be booked by your bank yet",
  balancesMatch: "Balances match your bank's.",
  balancesOff: "will not match your bank's balances.",
}

export const AMEND_REFUSAL_NOTE: Record<
  NonNullable<IdentifiableStagedTransaction["amend_refusal"]>,
  string
> = {
  target_gone:
    "Cannot be corrected: the ledger transaction is gone. Undo your choice.",
  not_one_entry:
    "Cannot be corrected: the ledger transaction does not have exactly one entry on this account and asset. Undo your choice.",
  unreadable:
    "Cannot be corrected: the ledger transaction cannot be read. Undo your choice.",
}
