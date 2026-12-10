import { Button } from "@ui-sdk/react/button"

import type { Category } from "@/lib/domain/refs"
import { countOf, formatDateStamp } from "@/lib/format"
import type { TransactionId, UserId } from "@/lib/query"
import { ConfirmDialog } from "@/components/primitives"
import { LoadingState } from "@/components/states"

import type { LedgerGroupRow, LedgerTransactionRow } from "../api"
import {
  inverseIntent,
  useApplyVisibility,
  useDeleteTransactionGroup,
  writtenSubjects,
} from "../api"
import { useCategoryNames } from "../explore/category-names"

import type { DrawerPanelParts } from "./drawer-panel"
import { GroupDetail } from "./group-detail-view"
import { groupDeletedToast, markedReviewedToast, restoredToast } from "./toasts"

const FALLBACK_TITLE = "Group"

function deleteBody(group: LedgerGroupRow): string {
  return `“${group.description.primary}” and the ${countOf(group.childCount, "transaction")} in it will be deleted. This cannot be undone.`
}

export interface GroupDrawerProps {
  userId: UserId
  group: LedgerGroupRow | null
  onOpenChange: (open: boolean) => void
  onEdit: () => void
  onOpenChild?: (transactionId: TransactionId) => void
  onAddChild?: (group: LedgerGroupRow) => void
  onRemoveChild?: (child: LedgerTransactionRow, group: LedgerGroupRow) => void
  isGroupWriting?: boolean
}

export function useGroupDrawerPanel({
  userId,
  group,
  onOpenChange,
  onEdit,
  onOpenChild,
  onAddChild,
  onRemoveChild,
  isGroupWriting = false,
}: GroupDrawerProps): DrawerPanelParts {
  const removeGroup = useDeleteTransactionGroup(userId)
  const visibility = useApplyVisibility(userId)
  const categoryNames = useCategoryNames(userId)
  const categoryName = (category: Category) =>
    categoryNames(category.id) ?? category.name

  const markReviewed = () => {
    if (group === null) return
    visibility.applyIntent(group.children, "markReviewed", {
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
    })
  }

  // The sheet closes before the write so it never asks for the group the delete removes.
  const confirmDelete = () => {
    if (group === null) return
    onOpenChange(false)
    removeGroup.mutate(
      { groupId: group.groupId },
      { onSuccess: groupDeletedToast }
    )
  }

  return {
    title: group?.description.primary ?? FALLBACK_TITLE,
    ...(group === null
      ? {}
      : {
          description: `Group of ${countOf(group.childCount, "transaction")} · ${formatDateStamp(group.date, { year: "always" })}`,
        }),
    headerActions: null,
    footer:
      group === null ? null : (
        <>
          <Button data-variant="solid" onClick={onEdit}>
            Edit
          </Button>
          {onAddChild === undefined ? null : (
            <Button
              disabled={isGroupWriting}
              onClick={() => {
                onAddChild(group)
              }}
            >
              Add transactions
            </Button>
          )}
          <ConfirmDialog
            key={group.groupId}
            trigger={
              <Button
                data-variant="destructive"
                disabled={removeGroup.isPending}
              >
                Delete
              </Button>
            }
            title="Delete this group?"
            description={deleteBody(group)}
            confirmLabel="Delete group"
            onConfirm={confirmDelete}
          />
        </>
      ),
    body:
      group === null ? (
        <LoadingState label="Loading group" />
      ) : (
        <GroupDetail
          group={group}
          categoryName={categoryName}
          isWriting={isGroupWriting}
          onMarkReviewed={markReviewed}
          isMarkingReviewed={visibility.isPending}
          {...(onOpenChild === undefined ? {} : { onOpenChild })}
          {...(onRemoveChild === undefined
            ? {}
            : {
                onRemoveChild: (child: LedgerTransactionRow) => {
                  // The server deletes a group left empty; closing first keeps the sheet
                  // from asking for the deleted group.
                  if (group.children.length === 1) onOpenChange(false)
                  onRemoveChild(child, group)
                },
              })}
        />
      ),
  }
}
