import { useRef } from "react"
import { Button } from "@ui-sdk/react/button"
import { FileTextIcon, LoaderCircleIcon, XIcon } from "lucide-react"

import type { ImportDateOrder, ImportFileSource } from "@/api"
import { Section } from "@/components/primitives"
import { useAiFeaturesGate } from "@/features/ai-features"
import {
  discardUploadedFile,
  Dropzone,
  formatBytes,
  IMPORT_POLICY,
  UPLOAD_PHASES,
  UploadList,
  useUploadQueue,
} from "@/features/uploads"
import { countOf } from "@/lib/format"

import type { ImportFileView, ImportSessionParams } from "./api"
import {
  useAttachImportFiles,
  useDetachImportFile,
  useImportFileViews,
  useReadImportFileDates,
  useRetryImportFile,
} from "./api"
import { fileStatusLabel } from "./status"

const DATE_ORDER_COPY: Record<
  ImportDateOrder,
  { line: string; other: ImportDateOrder; button: string; label: string }
> = {
  day_first: {
    line: "Dates read day first: 03/11 is 3 November.",
    other: "month_first",
    button: "Read month first",
    label: "month first",
  },
  month_first: {
    line: "Dates read month first: 03/11 is 11 March.",
    other: "day_first",
    button: "Read day first",
    label: "day first",
  },
}

function fileName(view: ImportFileView): string {
  return view.details?.original_name ?? "Loading…"
}

function dateOrderOf(file: ImportFileSource) {
  return file.date_order === null || file.date_order === undefined
    ? undefined
    : DATE_ORDER_COPY[file.date_order]
}

function isReading(file: ImportFileSource): boolean {
  return (
    (file.status === "pending" || file.status === "processing") &&
    (file.paused_until === null || file.paused_until === undefined)
  )
}

// A file that was read says what it holds; any other state is named.
function fileFacts(view: ImportFileView): string {
  const { file, details } = view
  if (file.status !== "parsed") return fileStatusLabel(file)
  const facts = [
    details === undefined ? null : formatBytes(details.size_bytes),
    file.recorded_transactions > 0
      ? countOf(file.recorded_transactions, "transaction")
      : null,
  ].filter((fact) => fact !== null)
  return facts.length === 0 ? fileStatusLabel(file) : facts.join(" · ")
}

// Retry and the date-order button vanish while the file is read again, so focus moves to Remove.
function FileActions({
  view,
  onReadDates,
  onRetry,
  onRemove,
}: {
  view: ImportFileView
  onReadDates: (dateOrder: ImportDateOrder) => void
  onRetry: () => void
  onRemove: () => void
}) {
  const removeRef = useRef<HTMLButtonElement>(null)
  const { file } = view
  const name = fileName(view)
  const dates = file.status === "parsed" ? dateOrderOf(file) : undefined

  return (
    <div data-slot="item-actions">
      {dates === undefined ? null : (
        <Button
          data-size="sm"
          aria-label={`Read the dates in ${name} ${dates.label}`}
          onClick={() => {
            removeRef.current?.focus()
            onReadDates(dates.other)
          }}
        >
          {dates.button}
        </Button>
      )}
      {file.status === "failed" ? (
        <Button
          data-size="sm"
          aria-label={`Retry ${name}`}
          onClick={() => {
            removeRef.current?.focus()
            onRetry()
          }}
        >
          Retry
        </Button>
      ) : null}
      <Button
        ref={removeRef}
        data-variant="ghost"
        data-size="icon-sm"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
}

export function ImportFiles({
  params,
  files,
  acceptsFiles,
}: {
  params: ImportSessionParams
  files: readonly ImportFileSource[]
  acceptsFiles: boolean
}) {
  const views = useImportFileViews(params.userId, files)
  const attachAsync = useAttachImportFiles(params).mutateAsync
  const detach = useDetachImportFile(params)
  const retryAsync = useRetryImportFile(params).mutateAsync
  const readDatesAsync = useReadImportFileDates(params).mutateAsync
  const aiGate = useAiFeaturesGate(params.userId)
  const queue = useUploadQueue({
    userId: params.userId,
    policy: IMPORT_POLICY,
    onUploaded: async (fileId) => {
      await aiGate.requireAiConsent(() => attachAsync({ fileIds: [fileId] }))
    },
    onRemoved: (fileId) => {
      void discardUploadedFile(params.userId, fileId)
    },
  })
  const uploads = queue.items.filter(
    (item) => item.phase !== UPLOAD_PHASES.done
  )
  const chooseRef = useRef<HTMLButtonElement>(null)
  const focusChoose = () => chooseRef.current?.focus()
  const empty = views.length === 0 && uploads.length === 0

  return (
    <div data-slot="import-files" data-empty={empty ? "" : undefined}>
      <Section title="Files">
        {aiGate.dialog}
        {views.length > 0 ? (
          <ul aria-label="Files" data-slot="item-rows">
            {views.map((view) => {
              const { file } = view
              const dates = dateOrderOf(file)
              return (
                <li key={file.id}>
                  <div data-slot="item">
                    <div data-slot="item-media" data-variant="icon">
                      {isReading(file) ? (
                        <LoaderCircleIcon
                          data-slot="import-spinner"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileTextIcon aria-hidden="true" />
                      )}
                    </div>
                    <div data-slot="item-content">
                      <div data-slot="item-title">{fileName(view)}</div>
                      <div
                        data-slot="item-description"
                        data-state={
                          file.status === "failed" ? "error" : undefined
                        }
                      >
                        {fileFacts(view)}
                        {file.error_message === null ||
                        file.error_message === undefined
                          ? null
                          : `. ${file.error_message}`}
                      </div>
                      {dates === undefined ? null : (
                        <div data-slot="item-description">{dates.line}</div>
                      )}
                    </div>
                    {acceptsFiles ? (
                      <FileActions
                        view={view}
                        onReadDates={(dateOrder) => {
                          aiGate.runWithAiConsent(() =>
                            readDatesAsync({
                              fileId: file.file_id,
                              dateOrder,
                            })
                          )
                        }}
                        onRetry={() => {
                          aiGate.runWithAiConsent(() =>
                            retryAsync({ fileId: file.file_id })
                          )
                        }}
                        onRemove={() => {
                          focusChoose()
                          detach.mutate({ fileId: file.file_id })
                        }}
                      />
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : null}
        {uploads.length > 0 ? (
          <UploadList
            items={uploads}
            queue={queue}
            label="Uploading"
            onRemoved={focusChoose}
          />
        ) : null}
        {acceptsFiles ? (
          <Dropzone
            policy={IMPORT_POLICY}
            onFiles={queue.add}
            triggerRef={chooseRef}
            {...(empty ? { headline: "Drop statements here" } : {})}
          />
        ) : views.length === 0 ? (
          <p data-slot="cell-muted">No files</p>
        ) : null}
      </Section>
    </div>
  )
}
