import { useId, type Ref } from "react"
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
} from "@ui-sdk/react/file-input"

import { DROPZONE_CHOOSE } from "../copy"
import { formatBytes, type UploadPolicy } from "../policy"

const NO_FILES: File[] = []

export function Dropzone({
  policy,
  onFiles,
  disabled = false,
  headline,
  triggerRef,
}: {
  policy: UploadPolicy
  onFiles: (files: readonly File[]) => void
  disabled?: boolean
  headline?: string
  triggerRef?: Ref<HTMLButtonElement>
}) {
  const hintId = useId()

  return (
    <div data-slot="dropzone">
      <FileInput
        multiple
        disabled={disabled}
        {...(policy.mimeTypes === null ? {} : { accept: policy.mimeTypes })}
        minSize={1}
        maxSize={policy.maxBytes}
        value={NO_FILES}
        onValueChange={(_value, details) => {
          if (details.added.length > 0) onFiles(details.added)
        }}
        onReject={(rejected) => {
          onFiles(rejected.map((rejection) => rejection.file))
        }}
      >
        <FileInputDropzone>
          {headline === undefined ? null : <p>{headline}</p>}
          <FileInputTrigger ref={triggerRef} aria-describedby={hintId}>
            {DROPZONE_CHOOSE}
          </FileInputTrigger>
          <p id={hintId}>
            {`${policy.typesLabel}, up to ${formatBytes(policy.maxBytes)} each`}
          </p>
        </FileInputDropzone>
      </FileInput>
    </div>
  )
}
