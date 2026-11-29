import { useState, type ReactNode } from "react"

import { useUserId } from "@/auth"
import { Figure } from "@/components/figure"
import { ErrorStateFor } from "@/components/layout/error-states"
import { DataTable, Section } from "@/components/primitives"
import { LoadingState } from "@/components/states"
import type {
  LedgerFilterToken,
  LedgerTransactionRow,
} from "@/features/transactions/api"
import {
  isTransactionRow,
  nativeFigureProps,
  useLedger,
} from "@/features/transactions/api"
import { TransactionPanel } from "@/features/transactions/drawer"
import { useTransactionEditor } from "@/features/transactions/editor"
import { formatDayLabel } from "@/lib/format"

const RECENT_LIMIT = 5

export function RecentTransactions({
  tokens,
  emptyBody,
  viewAll,
  title = "Recent transactions",
}: {
  tokens: readonly LedgerFilterToken[]
  emptyBody: string
  viewAll?: ReactNode
  title?: ReactNode
}) {
  const userId = useUserId()
  const editor = useTransactionEditor()
  const [openRow, setOpenRow] = useState<LedgerTransactionRow | null>(null)
  const ledger = useLedger({ userId, tokens, limit: RECENT_LIMIT })
  const rows = ledger.rows.slice(0, RECENT_LIMIT).filter(isTransactionRow)

  return (
    <div data-slot="recent-transactions">
      <Section title={title} actions={rows.length === 0 ? undefined : viewAll}>
        {ledger.isPending ? (
          <LoadingState label="Loading transactions" />
        ) : ledger.isError ? (
          <ErrorStateFor error={ledger.error} onRetry={ledger.refetch} />
        ) : rows.length === 0 ? (
          <p>{emptyBody}</p>
        ) : (
          <DataTable<LedgerTransactionRow>
            caption="Recent transactions"
            rows={rows}
            rowKey={(row) => row.rowId}
            onRowActivate={setOpenRow}
            currentRowKey={openRow?.rowId ?? null}
            columns={[
              {
                id: "date",
                header: "Date",
                cell: (row) => formatDayLabel(row.date),
              },
              {
                id: "description",
                header: "Description",
                rowHeader: true,
                cell: (row) =>
                  row.isUnreviewed
                    ? `${row.description.primary} · Unreviewed`
                    : row.description.primary,
              },
              {
                id: "type",
                header: "Type",
                showFrom: "stacked",
                cell: (row) => row.typeName,
              },
              {
                id: "amount",
                header: "Amount",
                numeric: true,
                cell: (row) =>
                  row.primaryAmount === null ? (
                    <Figure value={null} emptyLabel="No amount" />
                  ) : (
                    <Figure
                      {...nativeFigureProps(row.primaryAmount)}
                      intent={row.figureIntent}
                    />
                  ),
              },
            ]}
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
              if (!next) setOpenRow(null)
            },
            onDeleted: () => {
              setOpenRow(null)
            },
          }}
        />
      </Section>
    </div>
  )
}
