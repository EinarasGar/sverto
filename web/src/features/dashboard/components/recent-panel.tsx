import { useCallback, useMemo, useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { useShellWidth, type ShellWidth } from "@/components/layout/breakpoints"
import { ErrorStateFor } from "@/components/layout/error-states"
import { Section } from "@/components/primitives"
import { EmptyState, LoadingState } from "@/components/states"
import type { LedgerDay, LedgerResult } from "@/features/transactions/api"
import { TransactionPanel } from "@/features/transactions/drawer"
import {
  NEW_TRANSACTION,
  type TransactionEditorController,
} from "@/features/transactions/editor"
import { useCategoryNames } from "@/features/transactions/explore/category-names"
import { transactionRowIndex } from "@/features/transactions/explore/ledger-days"
import { LedgerTable } from "@/features/transactions/explore/ledger-table"
import type { Category } from "@/lib/domain/refs"
import type { TransactionId } from "@/lib/query"

const ROW_LIMIT: Record<ShellWidth, number> = {
  full: 8,
  tight: 8,
  stacked: 5,
  phone: 3,
}

// The newest rows of the Transactions page's first page, still in their days.
function newestDays(
  ledger: LedgerResult,
  limit: number
): { days: LedgerDay[]; oldestDayIsPartial: boolean } {
  const days: LedgerDay[] = []
  let left = limit
  for (const day of ledger.days) {
    if (left <= 0) break
    days.push(
      day.rows.length <= left ? day : { ...day, rows: day.rows.slice(0, left) }
    )
    left -= day.rows.length
  }
  const tookEveryLoadedDay = days.length === ledger.days.length
  return {
    days,
    oldestDayIsPartial: left < 0 || (tookEveryLoadedDay && ledger.hasNextPage),
  }
}

export function RecentPanel({
  ledger,
  editor,
}: {
  ledger: LedgerResult
  editor: TransactionEditorController
}) {
  const width = useShellWidth()
  const userId = useUserId()
  const navigate = useNavigate()
  const categoryNames = useCategoryNames(userId)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [openId, setOpenId] = useState<TransactionId | null>(null)

  const { days, oldestDayIsPartial } = useMemo(
    () => newestDays(ledger, ROW_LIMIT[width]),
    [ledger, width]
  )
  const rowsById = useMemo(() => transactionRowIndex(days), [days])
  const openRow = openId === null ? null : (rowsById[openId] ?? null)
  const isEmpty = !ledger.isPending && !ledger.isError && ledger.isEmpty

  const categoryName = useCallback(
    (category: Category) => categoryNames(category.id) ?? category.name,
    [categoryNames]
  )

  return (
    <div data-slot="dashboard-recent">
      <Section
        title="Recent transactions"
        actions={
          isEmpty ? undefined : (
            <Button data-size="sm" render={<Link to="/transactions" />}>
              View all
              <span data-slot="visually-hidden"> transactions</span>
            </Button>
          )
        }
      >
        {ledger.isPending ? (
          <LoadingState label="Loading recent transactions" />
        ) : ledger.isError ? (
          <ErrorStateFor error={ledger.error} onRetry={ledger.refetch} />
        ) : isEmpty ? (
          <EmptyState
            headline="No transactions yet"
            headingLevel="none"
            actions={[
              {
                label: NEW_TRANSACTION,
                kind: "primary",
                onClick: () => {
                  editor.openCreate()
                },
              },
            ]}
          />
        ) : (
          <LedgerTable
            compact
            days={days}
            selection={null}
            categoryName={categoryName}
            onOpenTransaction={setOpenId}
            onOpenGroup={(groupId) => {
              void navigate({ to: "/transactions", search: { tx: groupId } })
            }}
            openId={openId}
            expanded={expanded}
            onToggleExpanded={(rowId) => {
              const next = new Set(expanded)
              if (next.has(rowId)) next.delete(rowId)
              else next.add(rowId)
              setExpanded(next)
            }}
            oldestDayIsPartial={oldestDayIsPartial}
            scopedAccountId={undefined}
          />
        )}

        <TransactionPanel
          userId={userId}
          editor={editor}
          view={{
            transactionId: openRow?.transactionId ?? null,
            open: openRow !== null,
            row: openRow,
            onOpenChange: (next) => {
              if (!next) setOpenId(null)
            },
            onDeleted: () => {
              setOpenId(null)
            },
          }}
        />
      </Section>
    </div>
  )
}
