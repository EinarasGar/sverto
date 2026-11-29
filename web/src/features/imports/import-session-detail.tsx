import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { LoaderCircleIcon } from "lucide-react"

import type {
  ImportBankAccountSource,
  ImportFileSource,
  ImportSessionDetailResponse,
} from "@/api"
import { useUserId } from "@/auth"
import {
  PageHeader,
  PageHeaderBackLink,
  Section,
  Stack,
} from "@/components/primitives"
import { ErrorState } from "@/components/states"
import { countOf, formatDateTimeStamp } from "@/lib/format"
import type { ImportSessionId } from "@/lib/query"

import type { ImportSessionParams } from "./api"
import {
  useImportFileViews,
  useImportSessionSuspense,
  useRefetchWithDetail,
  useRetryImportClassification,
} from "./api"
import { bankSourceLabel } from "./bank-source"
import { ImportBankSources } from "./import-bank-sources"
import { ImportDeleteDialog } from "./import-delete-dialog"
import { ImportFiles } from "./import-files"
import { type BalanceAsk, ImportItems } from "./import-items"
import { ImportQuestions } from "./import-questions"
import { importSessionTitle, useAccountNames } from "./session-title"
import {
  acceptsFiles,
  BANK_SOURCE_COPY,
  FILE_SOURCE_COPY,
  isFinished,
  type OpenInput,
  type SourceCopy,
} from "./status"

// What the server is doing while the person waits. Nothing is shown once it is their turn:
// the first section on the page is then the thing to do.
function WorkingNotice({
  params,
  detail,
  sourceCopy,
}: {
  params: ImportSessionParams
  detail: ImportSessionDetailResponse
  sourceCopy: SourceCopy
}) {
  const retry = useRetryImportClassification(params)
  const { status, classification } = detail.session
  if (!acceptsFiles(status)) return null

  if (classification.status === "failed") {
    return (
      <ErrorState
        headingLevel="none"
        headline="Categorising failed"
        {...(classification.error_message
          ? { body: classification.error_message }
          : {})}
        actions={[
          {
            label: "Retry categorising",
            onClick: () => {
              if (!retry.isPending) retry.mutate()
            },
          },
        ]}
      />
    )
  }

  const reading = detail.sources.filter(
    (source) =>
      source.kind === "file" &&
      (source.status === "pending" || source.status === "processing")
  ).length
  const categorising =
    classification.status === "waiting" || classification.status === "running"
  if (reading === 0 && !categorising) return null

  return (
    <div role="status" data-slot="alert">
      <LoaderCircleIcon data-slot="import-spinner" aria-hidden="true" />
      <div data-slot="alert-title">
        {reading > 0
          ? `Reading ${countOf(reading, "file")}`
          : "Categorising transactions"}
      </div>
      <div data-slot="alert-description">
        {reading > 0 ? "" : `${sourceCopy.reconciling} `}
        This continues if you leave the page.
      </div>
    </div>
  )
}

export function ImportSessionDetail({
  sessionId,
}: {
  sessionId: ImportSessionId
}) {
  const userId = useUserId()
  const params = { userId, sessionId }
  const detail = useImportSessionSuspense(params)
  useRefetchWithDetail(params, detail)
  const { session } = detail
  const accountNames = useAccountNames(session.accounts)
  const files = detail.sources.filter(
    (source): source is ImportFileSource => source.kind === "file"
  )
  const banks = detail.sources.filter(
    (source): source is ImportBankAccountSource =>
      source.kind === "bank_account"
  )
  const views = useImportFileViews(userId, files)
  const sourceNames: Record<string, string> = {}
  for (const view of views) {
    if (view.details !== undefined) {
      sourceNames[view.file.id] = view.details.original_name
    }
  }
  for (const bank of banks) {
    sourceNames[bank.id] = bankSourceLabel(bank).title
  }
  const bankOnly = files.length === 0 && banks.length > 0
  const sourceCopy = bankOnly ? BANK_SOURCE_COPY : FILE_SOURCE_COPY
  const editable = acceptsFiles(session.status)
  const openInput: OpenInput = {
    questions: detail.open_asks.some((ask) => ask.kind !== "no_checkpoint"),
    failedFiles: files.some((file) => file.status === "failed"),
  }
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)

  const filesSection = bankOnly ? null : (
    <ImportFiles params={params} files={files} acceptsFiles={editable} />
  )
  // A file that could not be read is the thing to deal with, so its section leads.
  const filesLead = editable && openInput.failedFiles

  return (
    <div data-slot="import-session">
      <Stack gap={6}>
        <PageHeader
          back={
            <PageHeaderBackLink render={<Link to="/imports" />}>
              Imports
            </PageHeaderBackLink>
          }
          title={importSessionTitle(session.created_at, accountNames)}
          {...(accountNames.length === 0
            ? {}
            : {
                description: `Started ${formatDateTimeStamp(session.created_at)}`,
              })}
          actions={
            <Button
              onClick={() => {
                setDeleting(true)
              }}
            >
              Delete import
            </Button>
          }
        />
        <WorkingNotice
          params={params}
          detail={detail}
          sourceCopy={sourceCopy}
        />
        {isFinished(session.status) ? (
          <div data-slot="import-outcome">
            <Section
              title="Import applied"
              actions={
                <Button
                  render={
                    <Link
                      to="/transactions"
                      search={
                        session.accounts.length === 1
                          ? { account: session.accounts[0] }
                          : {}
                      }
                    />
                  }
                >
                  View in Transactions
                </Button>
              }
            >
              {null}
            </Section>
          </div>
        ) : null}
        {filesLead ? filesSection : null}
        {editable ? (
          <ImportQuestions
            params={params}
            asks={detail.open_asks}
            sourceNames={sourceNames}
            pending={detail.counts.pending}
          />
        ) : null}
        <ImportItems
          params={params}
          status={session.status}
          classification={session.classification}
          balanceAsks={detail.open_asks.filter(
            (ask): ask is BalanceAsk => ask.kind === "no_checkpoint"
          )}
          sourceCopy={sourceCopy}
          editable={editable}
          hasBankSource={banks.length > 0}
          openInput={openInput}
        />
        <ImportBankSources sources={banks} />
        {filesLead ? null : filesSection}
        <ImportDeleteDialog
          userId={userId}
          sessionId={sessionId}
          lost={sourceCopy.deleted}
          pendingBankLinks={isFinished(session.status) ? 0 : banks.length}
          completed={isFinished(session.status)}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => {
            void navigate({ to: "/imports" })
          }}
        />
      </Stack>
    </div>
  )
}
