import { countOf } from "@/lib/format"

import { UPLOAD_PHASES, type UploadPhase } from "./use-upload-queue"

export const SNAP_A_RECEIPT = "Upload receipt"

export const RECEIPT_DIALOG_TITLE = SNAP_A_RECEIPT

export const RECEIPT_DROPZONE_HEADLINE = "Drop receipts here"

export const DROPZONE_CHOOSE = "Choose files"

export const RECEIPT_DIALOG_CLOSE = "Done"

export const RECEIPT_READING_TITLE = "Receipts"

export const RECEIPT_LINKING_LABEL = "Sending to Myra"

export const ATTACH_LABEL = "Attach files"

export const ATTACHMENTS_STILL_UPLOADING =
  "Wait for uploads to finish before sending."

// Rejected, failed and cancelled uploads always carry a reason, which is shown instead.
const PHASE_LABELS: Partial<Record<UploadPhase, string>> = {
  [UPLOAD_PHASES.queued]: "Waiting",
  [UPLOAD_PHASES.registering]: "Preparing",
  [UPLOAD_PHASES.uploading]: "Uploading",
  [UPLOAD_PHASES.confirming]: "Finishing",
  [UPLOAD_PHASES.linking]: "Attaching",
  [UPLOAD_PHASES.done]: "Uploaded",
}

export function uploadPhaseLabel(phase: UploadPhase): string {
  return PHASE_LABELS[phase] ?? ""
}

const RECEIPT_STEP_LABELS: Record<string, string> = {
  downloading: "Fetching the file",
  extracting: "Reading the receipt",
  categorising: "Choosing categories",
  categorizing: "Choosing categories",
  saving_results: "Saving",
}

export function receiptStepLabel(step: string): string {
  return RECEIPT_STEP_LABELS[step] ?? step.replace(/_/g, " ")
}

export function reviewReadyReceiptsLabel(count: number): string {
  return `Review ${countOf(count, "ready receipt")}`
}
