import { useCallback } from "react"

import { getErrorMessage, normalizeError } from "@/lib/errors"
import type { UserId } from "@/lib/query"

import type { LedgerGroupRow, LedgerTransactionRow } from "../api"
import { useAddToGroup, useGroupTransactions, useRemoveFromGroup } from "../api"

import type { ResolvedGroupDraft } from "./members"
import { addedMemberIds, projectedGroup } from "./members"
import {
  addedToGroupToast,
  groupedToast,
  removedFromGroupToast,
  removeFailedToast,
  returnedToGroupToast,
  undoFailedToast,
  ungroupedToast,
} from "./toasts"

let provisionalCount = 0

function provisionalGroupId(): string {
  provisionalCount += 1
  return `provisional-group-${String(provisionalCount)}`
}

export interface GroupWriteOptions {
  readonly onSuccess?: () => void
  readonly onError?: (error: unknown) => void
}

export interface GroupActions {
  readonly createGroup: (
    resolved: ResolvedGroupDraft,
    options?: GroupWriteOptions
  ) => Promise<boolean>
  readonly addToGroup: (
    group: LedgerGroupRow,
    resolved: ResolvedGroupDraft,
    options?: GroupWriteOptions
  ) => Promise<boolean>
  readonly removeFromGroup: (
    row: LedgerTransactionRow,
    group: LedgerGroupRow
  ) => void
  readonly isCreating: boolean
  readonly isAdding: boolean
  readonly isRemoving: boolean
}

// Undo never deletes: deleting a group deletes the transactions inside it, so every reversal
// moves transactions back out of, or back into, a group.
export function useGroupActions(userId: UserId): GroupActions {
  const group = useGroupTransactions(userId)
  const add = useAddToGroup(userId)
  const remove = useRemoveFromGroup(userId)

  const detachAll = useCallback(
    async (groupId: string, members: readonly LedgerTransactionRow[]) => {
      try {
        for (const member of members) {
          await remove.mutateAsync({ groupId, transaction: member.raw })
        }
        ungroupedToast(members.length)
      } catch (error) {
        undoFailedToast(getErrorMessage(normalizeError(error)))
      }
    },
    [remove]
  )

  const createGroup = useCallback(
    async (resolved: ResolvedGroupDraft, options: GroupWriteOptions = {}) => {
      const response = await group
        .mutateAsync({
          provisionalGroupId: provisionalGroupId(),
          categoryId: resolved.categoryId,
          date: resolved.date,
          description: resolved.description,
          transactions: resolved.members.map((member) => member.raw),
        })
        .catch((error: unknown) => {
          options.onError?.(error)
          return null
        })
      if (response === null) return false
      const created = response.group.group_id
      groupedToast({
        count: resolved.members.length,
        onUndo: () => {
          void detachAll(created, resolved.members)
        },
      })
      options.onSuccess?.()
      return true
    },
    [group, detachAll]
  )

  const addToGroup = useCallback(
    async (
      target: LedgerGroupRow,
      resolved: ResolvedGroupDraft,
      options: GroupWriteOptions = {}
    ) => {
      const added = new Set(addedMemberIds(target, resolved))
      const addedMembers = resolved.members.filter((member) =>
        added.has(member.transactionId)
      )
      if (addedMembers.length === 0) {
        options.onSuccess?.()
        return true
      }

      const saved = await add
        .mutateAsync({ group: projectedGroup(target, resolved) })
        .then(() => true)
        .catch((error: unknown) => {
          options.onError?.(error)
          return false
        })
      if (!saved) return false
      addedToGroupToast({
        count: addedMembers.length,
        description: resolved.description,
        onUndo: () => {
          void detachAll(target.groupId, addedMembers)
        },
      })
      options.onSuccess?.()
      return true
    },
    [add, detachAll]
  )

  const removeFromGroup = useCallback(
    (row: LedgerTransactionRow, target: LedgerGroupRow) => {
      remove.mutate(
        { groupId: target.groupId, transaction: row.raw },
        {
          onSuccess: () => {
            removedFromGroupToast({
              description: row.description.primary,
              groupDescription: target.description.primary,
              onUndo: () => {
                add.mutate(
                  { group: target.raw },
                  {
                    onSuccess: () => {
                      returnedToGroupToast(row.description.primary)
                    },
                    onError: (error) => {
                      undoFailedToast(getErrorMessage(error))
                    },
                  }
                )
              },
            })
          },
          onError: (error) => {
            removeFailedToast(getErrorMessage(error))
          },
        }
      )
    },
    [remove, add]
  )

  return {
    createGroup,
    addToGroup,
    removeFromGroup,
    isCreating: group.isPending,
    isAdding: add.isPending,
    isRemoving: remove.isPending,
  }
}
