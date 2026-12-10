import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { QueryClient, QueryKey } from "@tanstack/react-query"

import type {
  AddIndividualTransactionResponse,
  TransactionInput,
  TransactionWithEntryIds,
  UpdateTransactionResponse,
} from "@/api"
import { IndividualTransactionsApiFactory, TransactionsApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { NormalizedError } from "@/lib/errors"
import type { TransactionId, UserId } from "@/lib/query"
import { mutationKeys, queryKeys, withNormalizedErrors } from "@/lib/query"

import { prefixOptimisticMutationOptions } from "../../api"
import { replaceTransactionInCache } from "./cache"

function ledgerPrefixes(userId: UserId): QueryKey[] {
  return [
    queryKeys.user(userId).transactions.all(),
    queryKeys.user(userId).accounts.all(),
  ]
}

function derivedFigures(userId: UserId): QueryKey[] {
  return [queryKeys.user(userId).portfolio.all()]
}

// A create is not optimistic: nothing says where the new row belongs, so the refetch does.
function invalidateLedger(queryClient: QueryClient, userId: UserId): void {
  for (const queryKey of [
    ...ledgerPrefixes(userId),
    ...derivedFigures(userId),
  ]) {
    void queryClient.invalidateQueries({ queryKey })
  }
}

export interface CreateTransactionVariables {
  readonly transaction: TransactionInput
}

export function useCreateTransaction(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation<
    AddIndividualTransactionResponse,
    NormalizedError,
    CreateTransactionVariables
  >({
    mutationKey: mutationKeys.user(userId).transactions(),
    meta: { suppressGlobalError: true },
    mutationFn: (variables) =>
      withNormalizedErrors(async () => {
        const response = await api(
          IndividualTransactionsApiFactory
        ).addIndividualTransaction(userId, {
          transaction: variables.transaction,
        })
        return response.data
      }),
    onSuccess: () => {
      invalidateLedger(queryClient, userId)
    },
  })
}

export interface UpdateTransactionVariables {
  readonly transactionId: TransactionId
  readonly transaction: TransactionWithEntryIds
}

export function useUpdateTransaction(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation(
    prefixOptimisticMutationOptions<
      UpdateTransactionResponse,
      UpdateTransactionVariables
    >({
      queryClient,
      mutationKey: mutationKeys.user(userId).transactions(),
      mutationFn: async (variables) => {
        const transactions = api(TransactionsApiFactory)
        const response = await transactions.updateAnExistingTransaction(
          variables.transactionId,
          userId,
          { transaction: variables.transaction }
        )
        // Saving an edit counts as reviewing it. The server leaves visibility alone on
        // update, so only an edit a person makes in a client does this.
        await transactions.setVisibilityForMultipleTransactions(userId, {
          transaction_ids: [variables.transactionId],
          visibility: "default",
        })
        return response.data
      },
      prefixes: ledgerPrefixes(userId),
      apply: (previous, variables) =>
        replaceTransactionInCache(
          previous,
          variables.transactionId,
          variables.transaction
        ),
      invalidate: derivedFigures(userId),
      meta: { suppressGlobalError: true },
    })
  )
}
