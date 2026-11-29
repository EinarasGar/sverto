import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  ChevronRightIcon,
  FileUpIcon,
  ListChecksIcon,
  LoaderCircleIcon,
  MessageCircleQuestionIcon,
} from "lucide-react"

import type {
  IdentifiableImportSessionResponse,
  ImportSessionStatus,
} from "@/api"
import { useUserId } from "@/auth"
import { DataTable, PageHeader, Section, Stack } from "@/components/primitives"
import { EmptyState, ErrorState, LoadingState } from "@/components/states"
import { useAiFeaturesGate } from "@/features/ai-features"
import { formatDateTimeStamp } from "@/lib/format"

import { importSessionsQueryOptions, useCreateImportSession } from "./api"
import { importSessionTitle, useAccountNames } from "./session-title"
import { isFinished, SESSION_STATUS_COPY, waitsOnYou } from "./status"

const HISTORY_ROWS_DRAWN = 5

function useStartImport() {
  const userId = useUserId()
  const createAsync = useCreateImportSession(userId).mutateAsync
  const navigate = useNavigate()
  const aiGate = useAiFeaturesGate(userId)

  return {
    dialog: aiGate.dialog,
    start: () =>
      aiGate
        .requireAiConsent(async () => {
          const session = await createAsync()
          await navigate({
            to: "/imports/$sessionId",
            params: { sessionId: session.id },
          })
        })
        .catch(() => undefined),
  }
}

function SessionTitle({
  session,
}: {
  session: IdentifiableImportSessionResponse
}) {
  const accountNames = useAccountNames(session.accounts)
  return importSessionTitle(session.created_at, accountNames)
}

function StatusIcon({ status }: { status: ImportSessionStatus }) {
  switch (status) {
    case "collecting":
      return <FileUpIcon aria-hidden="true" />
    case "parsing":
    case "reconciling":
      return <LoaderCircleIcon data-slot="import-spinner" aria-hidden="true" />
    case "needs_input":
      return <MessageCircleQuestionIcon aria-hidden="true" />
    case "proposal_ready":
    case "completed":
      return <ListChecksIcon aria-hidden="true" />
  }
}

// An import still open: what it is waiting on says more than when it started, so the
// state leads and the ones waiting on the person carry a badge.
function InProgress({
  sessions,
}: {
  sessions: readonly IdentifiableImportSessionResponse[]
}) {
  return (
    <Section title="In progress">
      <ul aria-label="Imports in progress" data-slot="item-rows">
        {sessions.map((session) => {
          const waiting = waitsOnYou(session.status)
          const started = `Started ${formatDateTimeStamp(session.created_at)}`
          return (
            <li key={session.id}>
              <Link
                to="/imports/$sessionId"
                params={{ sessionId: session.id }}
                data-slot="item"
                data-size="sm"
              >
                <div data-slot="item-media" data-variant="icon">
                  <StatusIcon status={session.status} />
                </div>
                <div data-slot="item-content">
                  <div data-slot="item-title">
                    <SessionTitle session={session} />
                    {waiting ? (
                      <span data-slot="badge" data-variant="outline">
                        {SESSION_STATUS_COPY[session.status].label}
                      </span>
                    ) : null}
                  </div>
                  <p data-slot="item-description">
                    {waiting
                      ? started
                      : `${SESSION_STATUS_COPY[session.status].label} · ${started}`}
                  </p>
                </div>
                <div data-slot="item-actions">
                  <ChevronRightIcon className="size-4" aria-hidden />
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function History({
  sessions,
}: {
  sessions: readonly IdentifiableImportSessionResponse[]
}) {
  const navigate = useNavigate()
  const [showAll, setShowAll] = useState(false)
  const drawn = showAll ? sessions : sessions.slice(0, HISTORY_ROWS_DRAWN)

  return (
    <Section title="History">
      <Stack gap={3} align="start">
        <DataTable<IdentifiableImportSessionResponse>
          caption="Completed imports"
          rows={drawn}
          rowKey={(session) => session.id}
          onRowActivate={(session) => {
            void navigate({
              to: "/imports/$sessionId",
              params: { sessionId: session.id },
            })
          }}
          columns={[
            {
              id: "import",
              header: "Import",
              rowHeader: true,
              cell: (session) => (
                <Link
                  to="/imports/$sessionId"
                  params={{ sessionId: session.id }}
                >
                  <SessionTitle session={session} />
                </Link>
              ),
            },
            {
              id: "started",
              header: "Started",
              numeric: true,
              cell: (session) => formatDateTimeStamp(session.created_at),
            },
          ]}
        />
        {drawn.length < sessions.length ? (
          <Button
            onClick={() => {
              setShowAll(true)
            }}
          >
            Show {sessions.length - drawn.length} more
          </Button>
        ) : null}
      </Stack>
    </Section>
  )
}

function SessionLists({ onStart }: { onStart: () => void }) {
  const userId = useUserId()
  const sessions = useQuery(importSessionsQueryOptions(userId))

  if (sessions.isPending) return <LoadingState label="Loading imports" />
  if (sessions.isError) {
    return (
      <ErrorState
        headline="Your imports could not be loaded."
        actions={[
          {
            label: "Try again",
            kind: "primary",
            onClick: () => {
              void sessions.refetch()
            },
          },
        ]}
      />
    )
  }
  if (sessions.data.length === 0) {
    return (
      <EmptyState
        headline="No imports yet"
        actions={[{ label: "New import", kind: "primary", onClick: onStart }]}
      />
    )
  }

  const open = sessions.data.filter((session) => !isFinished(session.status))
  const finished = sessions.data.filter((session) => isFinished(session.status))

  return (
    <>
      {open.length > 0 ? <InProgress sessions={open} /> : null}
      {finished.length > 0 ? <History sessions={finished} /> : null}
    </>
  )
}

export function ImportsIndex() {
  const { dialog, start } = useStartImport()
  const userId = useUserId()
  const sessions = useQuery(importSessionsQueryOptions(userId))
  // With no import yet the empty state carries the one button.
  const hasImports = (sessions.data?.length ?? 0) > 0

  return (
    <Stack gap={6}>
      {dialog}
      <PageHeader
        title="Imports"
        actions={
          hasImports ? (
            <Button data-variant="solid" onClick={start}>
              New import
            </Button>
          ) : undefined
        }
      />
      <SessionLists
        onStart={() => {
          void start()
        }}
      />
    </Stack>
  )
}
