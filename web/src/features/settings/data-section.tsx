import { Button } from "@ui-sdk/react/button"
import { DownloadIcon, FileTextIcon } from "lucide-react"

import type { ExportFormat, IdentifiableExport } from "@/api"
import { useUserId } from "@/auth"
import { formatDateTimeStamp } from "@/lib/format"
import { PageHeader, Stack, toast } from "@/components/primitives"
import { EmptyState, ErrorState, LoadingState } from "@/components/states"
import { formatBytes } from "@/features/uploads"

import { useCreateExport, useExportDownload, useExports } from "./api"
import { SettingsGroup } from "./settings-group"

const FORMATS: readonly ExportFormat[] = ["csv", "beancount"]

function formatLabel(format: ExportFormat): string {
  return format === "csv" ? "CSV" : "Beancount"
}

function createdLabel(row: IdentifiableExport): string {
  return formatDateTimeStamp(row.created_at, { year: "always" })
}

function ExportsTable() {
  const userId = useUserId()
  const exports = useExports(userId)
  const download = useExportDownload(userId)

  if (exports.isPending) return <LoadingState label="Loading exports" />
  if (exports.isError) {
    return (
      <ErrorState
        headline="Your exports could not be loaded"
        headingLevel="none"
        actions={[
          {
            label: "Try again",
            onClick: () => {
              void exports.refetch()
            },
          },
        ]}
      />
    )
  }
  if (exports.data.length === 0) {
    return <EmptyState headline="No exports yet" headingLevel="none" />
  }

  return (
    <ul data-slot="item-rows">
      {exports.data.map((row) => (
        <li key={row.id}>
          <div data-slot="item">
            <div data-slot="item-media" data-variant="icon">
              <FileTextIcon aria-hidden />
            </div>
            <div data-slot="item-content">
              <div data-slot="item-title">{formatLabel(row.format)}</div>
              <p data-slot="item-description">
                {createdLabel(row)} · {formatBytes(row.size_bytes)}
              </p>
            </div>
            <div data-slot="item-actions">
              <Button
                data-size="sm"
                onClick={() => download.mutateAsync(row).catch(() => undefined)}
              >
                <DownloadIcon aria-hidden />
                Download
                <span data-slot="visually-hidden">
                  {" "}
                  {formatLabel(row.format)} export from {createdLabel(row)}
                </span>
              </Button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function DataSection() {
  const createExport = useCreateExport(useUserId())

  return (
    <Stack gap={8}>
      <PageHeader title="Data" />
      <SettingsGroup
        title="Exports"
        note="A copy of your transactions as a file"
        action={FORMATS.map((format) => (
          <Button
            key={format}
            data-size="sm"
            disabled={
              createExport.isPending && createExport.variables.format !== format
            }
            onClick={() =>
              createExport
                .mutateAsync({ format })
                .then(() => {
                  toast.add({
                    type: "success",
                    title: `${formatLabel(format)} export created`,
                  })
                })
                .catch(() => undefined)
            }
          >
            Export {formatLabel(format)}
          </Button>
        ))}
      >
        <div data-slot="settings-card">
          <ExportsTable />
        </div>
      </SettingsGroup>
    </Stack>
  )
}
