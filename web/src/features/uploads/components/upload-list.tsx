import { Button } from "@ui-sdk/react/button"
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress"

import { Row, Stack } from "@/components/primitives"

import { uploadPhaseLabel } from "../copy"
import type { UploadItem, UploadQueue } from "../use-upload-queue"
import {
  isUploadInFlight,
  isUploadRetryable,
  UPLOAD_PHASES,
} from "../use-upload-queue"

type RowQueue = Pick<UploadQueue, "cancel" | "retry" | "dismiss">

function statusText(item: UploadItem, linkingLabel: string | undefined) {
  if (item.reason !== null) return item.reason
  if (item.phase === UPLOAD_PHASES.linking && linkingLabel !== undefined) {
    return linkingLabel
  }
  return uploadPhaseLabel(item.phase)
}

function UploadRow({
  item,
  queue,
  linkingLabel,
  onRemoved,
}: {
  item: UploadItem
  queue: RowQueue
  linkingLabel?: string
  onRemoved?: () => void
}) {
  const inFlight = isUploadInFlight(item.phase)
  const showProgress =
    item.phase === UPLOAD_PHASES.registering ||
    item.phase === UPLOAD_PHASES.uploading

  return (
    <li data-slot="upload-row" data-phase={item.phase}>
      <Stack gap={1}>
        <Row justify="between" wrap>
          <Stack gap={0}>
            <span>{item.name}</span>
            <span>{statusText(item, linkingLabel)}</span>
          </Stack>
          <Row>
            {inFlight ? (
              <Button
                aria-label={`Cancel ${item.name}`}
                onClick={() => {
                  queue.cancel(item.id)
                }}
              >
                Cancel
              </Button>
            ) : null}
            {isUploadRetryable(item.phase) ? (
              <Button
                aria-label={`Retry ${item.name}`}
                onClick={() => {
                  queue.retry(item.id)
                }}
              >
                Retry
              </Button>
            ) : null}
            {inFlight ? null : (
              <Button
                aria-label={`Remove ${item.name}`}
                onClick={() => {
                  onRemoved?.()
                  queue.dismiss(item.id)
                }}
              >
                Remove
              </Button>
            )}
          </Row>
        </Row>
        {showProgress ? (
          <Progress
            value={Math.round(item.progress * 100)}
            aria-label={`${item.name} upload`}
          >
            <ProgressValue />
            <ProgressTrack>
              <ProgressIndicator />
            </ProgressTrack>
          </Progress>
        ) : null}
      </Stack>
    </li>
  )
}

export function UploadList({
  items,
  queue,
  label,
  linkingLabel,
  onRemoved,
}: {
  items: readonly UploadItem[]
  queue: RowQueue
  label: string
  linkingLabel?: string
  onRemoved?: () => void
}) {
  if (items.length === 0) return null
  return (
    <div data-slot="upload-list">
      <Stack gap={3} render={<ul aria-label={label} />}>
        {items.map((item) => (
          <UploadRow
            key={item.id}
            item={item}
            queue={queue}
            {...(linkingLabel === undefined ? {} : { linkingLabel })}
            {...(onRemoved === undefined ? {} : { onRemoved })}
          />
        ))}
      </Stack>
    </div>
  )
}
