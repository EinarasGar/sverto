import { useMutation, useQueryClient } from "@tanstack/react-query"

import type {
  AddTransactionGroupResponse,
  GroupTransactionItem,
  RequiredIdentifiableTransaction,
  TransactionWithEntryIds,
  UpdateTransactionGroupResponse,
  UpdateTransactionResponse,
} from "@/api"
import {
  IndividualTransactionsApiFactory,
  TransactionGroupsApiFactory,
  TransactionsApiFactory,
} from "@/api"
import { api } from "@/lib/api"
import type {
  CategoryId,
  TransactionGroupId,
  TransactionId,
  UserId,
} from "@/lib/query"
import { mutationKeys, queryKeys } from "@/lib/query"

import { removeTransactionsFromCache, setVisibilityInCache } from "./cache"
import {
  collapseIntoGroupInCache,
  detachFromGroupInCache,
  updateGroupInCache,
} from "./group-cache"
import { prefixOptimisticMutationOptions } from "./optimistic"
import type {
  VisibilityIntent,
  VisibilityPlan,
  VisibilitySubject,
} from "./visibility"
import { planVisibility } from "./visibility"

function ledgerPrefixes(userId: UserId) {
  return [
    queryKeys.user(userId).transactions.all(),
    queryKeys.user(userId).accounts.all(),
  ]
}

function derivedFigures(userId: UserId) {
  return [queryKeys.user(userId).portfolio.all()]
}

export interface DeleteTransactionsVariables {
  readonly transactionIds?: readonly TransactionId[]
  readonly groupIds?: readonly TransactionGroupId[]
}

export function useDeleteTransactions(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<void, DeleteTransactionsVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        await api(TransactionsApiFactory).deleteMultipleTransactionsAndGroups(
          userId,
          {
            transaction_ids: [...(variables.transactionIds ?? [])],
            group_ids: [...(variables.groupIds ?? [])],
          }
        )
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        removeTransactionsFromCache(
          previous,
          new Set(variables.transactionIds ?? []),
          new Set(variables.groupIds ?? [])
        ),
      invalidate: derivedFigures(userId),
    })
  )
}

export interface DeleteTransactionVariables {
  readonly transactionId: TransactionId
}

export function useDeleteTransaction(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<void, DeleteTransactionVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        await api(TransactionsApiFactory).deleteAnExistingTransaction(
          variables.transactionId,
          userId
        )
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        removeTransactionsFromCache(
          previous,
          new Set([variables.transactionId]),
          new Set()
        ),
      invalidate: derivedFigures(userId),
    })
  )
}

export interface DeleteTransactionGroupVariables {
  readonly groupId: TransactionGroupId
}

export function useDeleteTransactionGroup(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<void, DeleteTransactionGroupVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        await api(TransactionGroupsApiFactory).deleteAnExistingTransactionGroup(
          variables.groupId,
          userId
        )
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        removeTransactionsFromCache(
          previous,
          new Set(),
          new Set([variables.groupId])
        ),
      invalidate: derivedFigures(userId),
    })
  )
}

export interface ApplyVisibilityVariables {
  readonly subjects: readonly VisibilitySubject[]
  readonly intent: VisibilityIntent
}

export interface ApplyVisibilityOptions {
  readonly onSuccess?: (plan: VisibilityPlan) => void
}

function applyPlanToCache(
  previous: unknown,
  variables: ApplyVisibilityVariables
): unknown {
  return planVisibility(variables.subjects, variables.intent).writes.reduce(
    (data, write) =>
      setVisibilityInCache(
        data,
        new Set(write.transactionIds),
        write.visibility
      ),
    previous
  )
}

export function useApplyVisibility(userId: UserId) {
  const queryClient = useQueryClient()

  const mutation = useMutation(
    prefixOptimisticMutationOptions<void, ApplyVisibilityVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        const plan = planVisibility(variables.subjects, variables.intent)
        for (const write of plan.writes) {
          await api(
            TransactionsApiFactory
          ).setVisibilityForMultipleTransactions(userId, {
            transaction_ids: [...write.transactionIds],
            visibility: write.visibility,
          })
        }
      },
      prefixes: ledgerPrefixes(userId),
      apply: applyPlanToCache,
      invalidate: derivedFigures(userId),
    })
  )

  return {
    ...mutation,
    applyIntent: (
      subjects: readonly VisibilitySubject[],
      intent: VisibilityIntent,
      options: ApplyVisibilityOptions = {}
    ): VisibilityPlan => {
      const plan = planVisibility(subjects, intent)
      if (plan.writes.length === 0) return plan
      const { onSuccess } = options
      mutation.mutate(
        { subjects, intent },
        onSuccess === undefined
          ? {}
          : {
              onSuccess: () => {
                onSuccess(plan)
              },
            }
      )
      return plan
    },
  }
}

export interface GroupTransactionsVariables {
  // Minted by the caller: `apply` runs once per cached query and must paint the same id.
  readonly provisionalGroupId: TransactionGroupId
  readonly categoryId: CategoryId
  readonly date: number
  readonly description: string
  readonly transactions: readonly RequiredIdentifiableTransaction[]
}

function groupPayload(variables: {
  readonly categoryId: CategoryId
  readonly date: number
  readonly description: string
  readonly transactions: readonly RequiredIdentifiableTransaction[]
}) {
  return {
    category_id: variables.categoryId,
    date: variables.date,
    description: variables.description,
    transactions: [...variables.transactions],
  }
}

function provisionalGroupItem(
  variables: GroupTransactionsVariables
): GroupTransactionItem {
  return {
    item_type: "group",
    group_id: variables.provisionalGroupId,
    category_id: variables.categoryId,
    date: variables.date,
    description: variables.description,
    transactions: [...variables.transactions],
  }
}

// Every group write reports its own failure (a form alert, the picker, or a toast), so the
// app-wide error toast stays out of it.
export function useGroupTransactions(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<
      AddTransactionGroupResponse,
      GroupTransactionsVariables
    >({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        const response = await api(
          TransactionGroupsApiFactory
        ).groupIndividualTransactions(userId, groupPayload(variables))
        return response.data
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        collapseIntoGroupInCache(previous, provisionalGroupItem(variables)),
      invalidate: derivedFigures(userId),
      meta: { suppressGlobalError: true },
    })
  )
}

export interface UpdateTransactionGroupVariables {
  // The complete membership: the server deletes any current member missing from it.
  readonly group: GroupTransactionItem
}

export function useUpdateTransactionGroup(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<
      UpdateTransactionGroupResponse,
      UpdateTransactionGroupVariables
    >({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        const response = await api(
          TransactionGroupsApiFactory
        ).updateTransactionGroup(
          variables.group.group_id,
          userId,
          groupPayload({
            categoryId: variables.group.category_id,
            date: variables.group.date,
            description: variables.group.description,
            transactions: variables.group.transactions,
          })
        )
        return response.data
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        updateGroupInCache(previous, variables.group),
      invalidate: derivedFigures(userId),
      meta: { suppressGlobalError: true },
    })
  )
}

export const useAddToGroup = useUpdateTransactionGroup

export interface RemoveFromGroupVariables {
  readonly groupId: TransactionGroupId
  readonly transaction: RequiredIdentifiableTransaction
}

// The PUT rewrites the transaction from the body and clears its group, so the body must be
// the transaction exactly as it is or the move-out would also edit it.
export function useRemoveFromGroup(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<
      UpdateTransactionResponse,
      RemoveFromGroupVariables
    >({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        const { transaction_id: _id, ...body } = variables.transaction
        const response = await api(
          IndividualTransactionsApiFactory
        ).updateAnExistingIndividualTransaction(
          userId,
          variables.transaction.transaction_id,
          { transaction: body as unknown as TransactionWithEntryIds }
        )
        return response.data
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        detachFromGroupInCache(previous, {
          groupId: variables.groupId,
          transaction: variables.transaction,
        }),
      invalidate: derivedFigures(userId),
      meta: { suppressGlobalError: true },
    })
  )
}
