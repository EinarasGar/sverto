import { Button } from "@ui-sdk/react/button"

import type { IdentifiableQuickUploadResponse } from "@/api"
import { Row, Stack } from "@/components/primitives"
import {
  isReceiptFailed,
  isReceiptReady,
} from "@/features/transactions/pending/api"
import { formatDateTimeStamp } from "@/lib/format"

import { receiptStepLabel } from "../copy"

function receiptTitle(upload: IdentifiableQuickUploadResponse): string {
  const data: unknown = upload.proposal_data
  if (typeof data === "object" && data !== null) {
    const description = (data as Record<string, unknown>)["description"]
    if (typeof description === "string" && description.trim() !== "") {
      return description
    }
  }
  return `Receipt, ${formatDateTimeStamp(upload.created_at)}`
}

function receiptStatus(
  upload: IdentifiableQuickUploadResponse,
  step: string | undefined
): string {
  if (isReceiptFailed(upload)) return "Myra could not read this receipt."
  if (isReceiptReady(upload)) return "Ready in Transactions"
  return step === undefined ? "Waiting for Myra" : receiptStepLabel(step)
}

function ReceiptProgressRow({
  upload,
  step,
  onRetry,
  onDiscard,
  busy = false,
}: {
  upload: IdentifiableQuickUploadResponse
  step?: string | undefined
  onRetry: () => void
  onDiscard: () => void
  busy?: boolean
}) {
  return (
    <li data-slot="receipt-progress-row" data-status={upload.status}>
      <Row justify="between" wrap>
        <Stack gap={0}>
          <span>{receiptTitle(upload)}</span>
          <span role="status">{receiptStatus(upload, step)}</span>
        </Stack>
        {isReceiptFailed(upload) ? (
          <Row>
            <Button disabled={busy} onClick={onRetry}>
              Try again
            </Button>
            <Button disabled={busy} onClick={onDiscard}>
              Discard
            </Button>
          </Row>
        ) : null}
      </Row>
    </li>
  )
}

export function ReceiptProgressList({
  uploads,
  steps,
  onRetry,
  onDiscard,
  busy = false,
  label,
}: {
  uploads: readonly IdentifiableQuickUploadResponse[]
  steps: Readonly<Record<string, string>>
  onRetry: (quickUploadId: string) => void
  onDiscard: (quickUploadId: string) => void
  busy?: boolean
  label: string
}) {
  if (uploads.length === 0) return null
  return (
    <div data-slot="receipt-progress-list">
      <Stack gap={3} render={<ul aria-label={label} />}>
        {uploads.map((upload) => (
          <ReceiptProgressRow
            key={upload.id}
            upload={upload}
            step={steps[upload.id]}
            busy={busy}
            onRetry={() => {
              onRetry(upload.id)
            }}
            onDiscard={() => {
              onDiscard(upload.id)
            }}
          />
        ))}
      </Stack>
    </div>
  )
}
