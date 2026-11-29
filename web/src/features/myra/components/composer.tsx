import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  createFileInputController,
  FileInput,
  FileInputTrigger,
} from "@ui-sdk/react/file-input"
import { Textarea } from "@ui-sdk/react/textarea"
import {
  ArrowUpIcon,
  PaperclipIcon,
  RotateCwIcon,
  SquareIcon,
  XIcon,
} from "lucide-react"

import type { UserId } from "@/lib/query"
import type { RunWithAiConsent } from "@/features/ai-features"
import type { UploadItem } from "@/features/uploads"
import {
  ATTACH_LABEL,
  ATTACHMENT_POLICY,
  ATTACHMENTS_STILL_UPLOADING,
  discardUploadedFile,
  UPLOAD_PHASES,
  useUploadQueue,
} from "@/features/uploads"

import type { ChatAttachment } from "../api"
import {
  ATTACHMENTS_LABEL,
  COMPOSER_PLACEHOLDER,
  MESSAGE_LABEL,
  REMOVE_ATTACHMENT,
  RETRY_ATTACHMENT,
  SEND,
  STOP,
} from "../copy"
import { Spinner } from "./spinner"

const NO_FILES: File[] = []

const SETTLED_BADLY = new Set<string>([
  UPLOAD_PHASES.failed,
  UPLOAD_PHASES.canceled,
  UPLOAD_PHASES.rejected,
])

function readyAttachments(
  items: readonly UploadItem[]
): readonly ChatAttachment[] {
  return items.flatMap((item) =>
    item.phase === UPLOAD_PHASES.done && item.fileId !== null
      ? [{ fileId: item.fileId, name: item.name }]
      : []
  )
}

export function Composer({
  userId,
  streaming,
  autoFocus,
  draft,
  onDraftChange,
  runWithAiConsent,
  onSend,
  onStop,
  note,
}: {
  userId: UserId
  streaming: boolean
  autoFocus: boolean
  draft: string
  onDraftChange: (value: string) => void
  runWithAiConsent: RunWithAiConsent
  onSend: (
    message: string,
    attachments: readonly ChatAttachment[]
  ) => Promise<void> | void
  onStop: () => void
  note?: ReactNode
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [picker] = useState(createFileInputController)
  const queue = useUploadQueue({
    userId,
    policy: ATTACHMENT_POLICY,
    onRemoved: (fileId) => {
      void discardUploadedFile(userId, fileId)
    },
  })

  useEffect(() => {
    if (draft !== "") inputRef.current?.focus()
  }, [draft])

  const attachments = readyAttachments(queue.items)
  const canSend =
    !streaming &&
    !queue.isBusy &&
    (draft.trim() !== "" || attachments.length > 0)

  const submit = () => {
    if (!canSend) return
    const message = draft.trim()
    runWithAiConsent(() => {
      const sent = onSend(message, attachments)
      onDraftChange("")
      queue.clearSettled()
      return sent
    })
  }

  return (
    <div
      data-slot="myra-composer"
      onClick={(event) => {
        if (event.target === event.currentTarget) inputRef.current?.focus()
      }}
    >
      {queue.items.length === 0 ? null : (
        <ul data-slot="myra-composer-files" aria-label={ATTACHMENTS_LABEL}>
          {queue.items.map((item) => {
            const failed = SETTLED_BADLY.has(item.phase)
            const uploading = !failed && item.phase !== UPLOAD_PHASES.done
            return (
              <li
                key={item.id}
                data-slot="myra-attachment"
                data-failed={failed ? "" : undefined}
              >
                {uploading ? <Spinner /> : <PaperclipIcon aria-hidden="true" />}
                <span>{item.name}</span>
                {failed && item.reason !== null ? (
                  <span data-slot="myra-attachment-reason">
                    {" · "}
                    {item.reason}
                  </span>
                ) : null}
                {item.phase === UPLOAD_PHASES.failed ||
                item.phase === UPLOAD_PHASES.canceled ? (
                  <Button
                    data-variant="ghost"
                    data-size="icon-xs"
                    aria-label={RETRY_ATTACHMENT(item.name)}
                    onClick={() => {
                      queue.retry(item.id)
                    }}
                  >
                    <RotateCwIcon aria-hidden="true" />
                  </Button>
                ) : null}
                <Button
                  data-variant="ghost"
                  data-size="icon-xs"
                  aria-label={REMOVE_ATTACHMENT(item.name)}
                  onClick={() => {
                    queue.dismiss(item.id)
                  }}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      <Textarea
        ref={inputRef}
        autoResize
        rows={1}
        autoFocus={autoFocus}
        value={draft}
        aria-label={MESSAGE_LABEL}
        placeholder={COMPOSER_PLACEHOLDER}
        submitShortcut="enter"
        onSubmit={submit}
        onValueChange={onDraftChange}
        onPaste={(event) => {
          const pasted = Array.from(event.clipboardData.files)
          if (pasted.length === 0) return
          event.preventDefault()
          queue.add(pasted)
        }}
      />
      <div data-slot="myra-composer-bar">
        <FileInputTrigger
          controller={picker}
          disabled={streaming}
          aria-label={ATTACH_LABEL}
        >
          <PaperclipIcon aria-hidden="true" />
        </FileInputTrigger>
        <div data-slot="myra-composer-end">
          {note}
          {streaming ? (
            <Button data-size="icon-sm" aria-label={STOP} onClick={onStop}>
              <SquareIcon aria-hidden="true" />
            </Button>
          ) : (
            <Button
              data-variant="solid"
              data-size="icon-sm"
              aria-label={SEND}
              disabled={!canSend}
              onClick={submit}
            >
              <ArrowUpIcon aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      {queue.isBusy ? (
        <p role="status" data-slot="visually-hidden">
          {ATTACHMENTS_STILL_UPLOADING}
        </p>
      ) : null}
      <FileInput
        controller={picker}
        multiple
        accept={ATTACHMENT_POLICY.accept}
        disabled={streaming}
        value={NO_FILES}
        onValueChange={(_files, details) => {
          if (details.added.length > 0) queue.add(details.added)
        }}
        onReject={(rejected) => {
          queue.add(rejected.map((rejection) => rejection.file))
        }}
      />
    </div>
  )
}
