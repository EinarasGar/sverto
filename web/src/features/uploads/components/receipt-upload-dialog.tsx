import { useMemo, useRef } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"

import { Row, Stack } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { useAiFeaturesGate } from "@/features/ai-features"
import {
  isReceiptFailed,
  isReceiptReady,
  isReceiptWorking,
  useCompleteQuickUpload,
  useCreateQuickUpload,
  useQuickUploads,
  useQuickUploadWatcher,
  useRetryQuickUpload,
} from "@/features/transactions/pending/api"
import type { UserId } from "@/lib/query"

import {
  RECEIPT_DIALOG_CLOSE,
  RECEIPT_DIALOG_TITLE,
  RECEIPT_DROPZONE_HEADLINE,
  RECEIPT_LINKING_LABEL,
  RECEIPT_READING_TITLE,
  reviewReadyReceiptsLabel,
} from "../copy"
import { RECEIPT_POLICY } from "../policy"
import { UPLOAD_PHASES, useUploadQueue } from "../use-upload-queue"
import { Dropzone } from "./dropzone"
import { ReceiptProgressList } from "./receipt-progress-list"
import { UploadList } from "./upload-list"

export function ReceiptUploadDialog({
  userId,
  open,
  onOpenChange,
  onReviewDrafts,
  finalFocus,
}: {
  userId: UserId
  open: boolean
  onOpenChange: (open: boolean) => void
  onReviewDrafts?: () => void
  finalFocus?: () => HTMLElement | null
}) {
  const chooseRef = useRef<HTMLButtonElement>(null)
  const uploads = useQuickUploads(userId)
  const watcher = useQuickUploadWatcher(userId)
  const createQuickUpload = useCreateQuickUpload(userId)
  const retryQuickUpload = useRetryQuickUpload(userId)
  const completeQuickUpload = useCompleteQuickUpload(userId)
  const aiGate = useAiFeaturesGate(userId)

  const createAsync = createQuickUpload.mutateAsync
  const retryAsync = retryQuickUpload.mutateAsync
  const queue = useUploadQueue({
    userId,
    policy: RECEIPT_POLICY,
    onUploaded: async (fileId) => {
      await aiGate.requireAiConsent(() => createAsync({ fileId }))
    },
  })

  const pendingUploads = queue.items.filter(
    (item) => item.phase !== UPLOAD_PHASES.done
  )
  const receipts = useMemo(
    () =>
      (uploads.data ?? []).filter(
        (upload) =>
          isReceiptWorking(upload) ||
          isReceiptFailed(upload) ||
          isReceiptReady(upload)
      ),
    [uploads.data]
  )
  const readyCount = receipts.filter(isReceiptReady).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent {...(finalFocus === undefined ? {} : { finalFocus })}>
        <div data-slot="receipt-upload-dialog">
          <Stack gap={4}>
            <DialogTitle>{RECEIPT_DIALOG_TITLE}</DialogTitle>
            <Dropzone
              policy={RECEIPT_POLICY}
              onFiles={queue.add}
              headline={RECEIPT_DROPZONE_HEADLINE}
              triggerRef={chooseRef}
            />
            <UploadList
              items={pendingUploads}
              queue={queue}
              label="Uploads"
              linkingLabel={RECEIPT_LINKING_LABEL}
              onRemoved={() => chooseRef.current?.focus()}
            />
            {receipts.length > 0 ? (
              <Stack gap={2}>
                <h3>{RECEIPT_READING_TITLE}</h3>
                <ReceiptProgressList
                  uploads={receipts}
                  steps={watcher.steps}
                  busy={
                    retryQuickUpload.isPending || completeQuickUpload.isPending
                  }
                  label={RECEIPT_READING_TITLE}
                  onRetry={(quickUploadId) => {
                    chooseRef.current?.focus()
                    aiGate.runWithAiConsent(() => retryAsync({ quickUploadId }))
                  }}
                  onDiscard={(quickUploadId) => {
                    chooseRef.current?.focus()
                    completeQuickUpload.mutate(
                      { quickUploadId, accepted: false },
                      {
                        onSuccess: () => {
                          toast.add({
                            type: "success",
                            title: "Receipt discarded",
                          })
                        },
                      }
                    )
                  }}
                />
              </Stack>
            ) : null}
            <Row justify="end" wrap>
              {onReviewDrafts !== undefined && readyCount > 0 ? (
                <Button onClick={onReviewDrafts}>
                  {reviewReadyReceiptsLabel(readyCount)}
                </Button>
              ) : null}
              <Button
                data-variant="solid"
                onClick={() => {
                  onOpenChange(false)
                }}
              >
                {RECEIPT_DIALOG_CLOSE}
              </Button>
            </Row>
          </Stack>
        </div>
        {aiGate.dialog}
      </DialogContent>
    </Dialog>
  )
}
