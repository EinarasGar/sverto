import type { ReactNode } from "react"
import { useEffect, useMemo, useRef } from "react"
import { Button } from "@ui-sdk/react/button"

import type { RequiredIdentifiableTransaction } from "@/api"
import type { Category } from "@/lib/domain/refs"
import { normalizeError } from "@/lib/errors"
import { formatDateStamp } from "@/lib/format"
import type { TransactionId, UserId } from "@/lib/query"
import { ErrorStateFor } from "@/components/layout/error-states"
import { ConfirmDialog } from "@/components/primitives"
import { LoadingState } from "@/components/states"

import type { LedgerTransactionRow, TransactionDetail } from "../api"
import {
  inverseIntent,
  toTransactionRow,
  useApplyVisibility,
  useDeleteTransaction,
  useTransactionDetail,
  writtenSubjects,
} from "../api"
import { useCategoryNames } from "../explore/category-names"
import {
  deletedToast,
  markedReviewedToast,
  notFoundToast,
  restoredToast,
} from "./toasts"
import { TransactionDetailList } from "./transaction-detail-view"

const LOADING_TRANSACTION = "Loading transaction"
const FALLBACK_TITLE = "Transaction"

function detailRow(
  detail: TransactionDetail,
  transactionId: TransactionId
): LedgerTransactionRow {
  const transaction = {
    ...detail.raw.transaction,
    transaction_id: transactionId,
  } as RequiredIdentifiableTransaction
  return toTransactionRow(transaction, detail.lookup)
}

// The server answers 500 for an id it does not hold and 400 for one that is not an id.
function isMissing(error: unknown): boolean {
  const { kind } = normalizeError(error)
  return kind === "notFound" || kind === "validation" || kind === "serverError"
}

function deleteBody(description: string): string {
  return `“${description}” will be removed from the ledger. This cannot be undone.`
}

export interface DrawerCursorProps {
  readonly position: number
  readonly total: number
  readonly totalIsLowerBound: boolean
  readonly canStepBack: boolean
  readonly canStepForward: boolean
  readonly isLoadingMore: boolean
  readonly onStep: (delta: number) => void
}

export interface TransactionDrawerProps {
  userId: UserId
  transactionId: TransactionId | null
  open: boolean
  onOpenChange: (open: boolean) => void
  row?: LedgerTransactionRow | null
  cursor?: DrawerCursorProps
  onEdit?: (transactionId: TransactionId) => void
  onAddToGroup?: (row: LedgerTransactionRow) => void
  onRemoveFromGroup?: (row: LedgerTransactionRow) => void
  groupLabel?: string | null
  isGroupWriting?: boolean
  onDeleted?: (transactionId: TransactionId) => void
}

export interface DrawerPanelParts {
  readonly title: ReactNode
  readonly description?: ReactNode
  readonly headerActions: ReactNode
  readonly footer: ReactNode
  readonly body: ReactNode
  readonly initialFocus?: () => HTMLElement | null
}

export function useDrawerPanel({
  userId,
  transactionId,
  open,
  onOpenChange,
  row: providedRow = null,
  cursor,
  onEdit,
  onAddToGroup,
  onRemoveFromGroup,
  groupLabel = null,
  isGroupWriting = false,
  onDeleted,
}: TransactionDrawerProps): DrawerPanelParts {
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const detail = useTransactionDetail({
    userId,
    transactionId: transactionId ?? "",
    enabled: open && transactionId !== null,
  })
  const deleteTransaction = useDeleteTransaction(userId)
  const visibility = useApplyVisibility(userId)

  const fetchedRow = useMemo(() => {
    if (detail.detail === undefined || transactionId === null) return null
    return detailRow(detail.detail, transactionId)
  }, [detail.detail, transactionId])

  const row = providedRow ?? fetchedRow
  const categoryNames = useCategoryNames(userId)
  const categoryName = (category: Category) =>
    categoryNames(category.id) ?? category.name

  const missing = row === null && detail.isError && isMissing(detail.error)
  const reportedMissing = useRef<TransactionId | null>(null)
  useEffect(() => {
    if (!missing || transactionId === null) return
    if (reportedMissing.current === transactionId) return
    reportedMissing.current = transactionId
    notFoundToast()
    onOpenChange(false)
  }, [missing, transactionId, onOpenChange])

  const markReviewed = () => {
    if (transactionId === null || row === null) return
    visibility.applyIntent(
      [{ transactionId, visibility: row.visibility }],
      "markReviewed",
      {
        onSuccess: (plan) => {
          markedReviewedToast({
            onUndo: () => {
              visibility.applyIntent(
                writtenSubjects(plan),
                inverseIntent(plan.intent),
                { onSuccess: restoredToast }
              )
            },
          })
        },
      }
    )
  }

  const confirmDelete = async () => {
    if (transactionId === null) return
    await deleteTransaction.mutateAsync({ transactionId })
    deletedToast()
    onDeleted?.(transactionId)
  }

  return {
    title: row?.description.primary ?? FALLBACK_TITLE,
    ...(row === null
      ? {}
      : {
          description: `${row.typeName} · ${formatDateStamp(row.date, { year: "always" })}`,
        }),
    initialFocus: () => bodyRef.current,
    headerActions: null,
    footer:
      row === null || transactionId === null ? null : (
        <>
          {onEdit === undefined ? null : (
            <Button
              data-variant="solid"
              onClick={() => {
                onEdit(transactionId)
              }}
            >
              Edit
            </Button>
          )}
          {row.groupId !== null && onRemoveFromGroup !== undefined ? (
            <Button
              disabled={isGroupWriting}
              onClick={() => {
                onRemoveFromGroup(row)
              }}
            >
              Remove from group
            </Button>
          ) : null}
          {row.groupId === null && onAddToGroup !== undefined ? (
            <Button
              disabled={isGroupWriting}
              onClick={() => {
                onAddToGroup(row)
              }}
            >
              Add to group
            </Button>
          ) : null}
          <ConfirmDialog
            key={transactionId}
            trigger={
              <Button
                data-variant="destructive"
                disabled={deleteTransaction.isPending}
              >
                Delete
              </Button>
            }
            title="Delete this transaction?"
            description={deleteBody(row.description.primary)}
            confirmLabel="Delete transaction"
            onConfirm={confirmDelete}
          />
        </>
      ),
    body: (
      <div
        ref={bodyRef}
        data-slot="transaction-detail"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (cursor === undefined) return
          if (event.key === "ArrowDown" || event.key === "j") {
            event.preventDefault()
            cursor.onStep(1)
          }
          if (event.key === "ArrowUp" || event.key === "k") {
            event.preventDefault()
            cursor.onStep(-1)
          }
        }}
      >
        {row === null ? (
          detail.isError && !missing ? (
            <ErrorStateFor error={detail.error} onRetry={detail.refetch} />
          ) : (
            <LoadingState label={LOADING_TRANSACTION} />
          )
        ) : (
          <TransactionDetailList
            row={row}
            categoryName={categoryName}
            groupLabel={groupLabel}
            onMarkReviewed={markReviewed}
            isMarkingReviewed={visibility.isPending}
          />
        )}
      </div>
    ),
  }
}
