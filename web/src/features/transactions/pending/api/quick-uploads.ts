import { useMemo } from "react"
import type { QueryClient } from "@tanstack/react-query"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type {
  GetQuickUploadMatchesResponse,
  IdentifiableQuickUploadResponse,
  MergeQuickUploadRequest,
  RequiredIdentifiableTransaction,
  TransactionInput,
} from "@/api"
import {
  AIQuickUploadApiFactory,
  IndividualTransactionsApiFactory,
  TransactionGroupsApiFactory,
} from "@/api"
import { api } from "@/lib/api"
import type {
  AccountId,
  AssetId,
  FileId,
  QuickUploadId,
  UserId,
} from "@/lib/query"
import {
  apiQueryOptions,
  mutationKeys,
  optimisticMutationOptions,
  optimisticUpdate,
  queryKeys,
  STALE_TIMES,
  withNormalizedErrors,
} from "@/lib/query"

import type { LedgerTransactionRow } from "../../api"
import { toLookupIndex, toTransactionRows } from "../../api"

const QUICK_UPLOAD_STATUS = {
  pending: "pending",
  processing: "processing",
  proposalReady: "proposal_ready",
  accepted: "accepted",
  rejected: "rejected",
  failed: "failed",
} as const

export function isReceiptReady(
  upload: IdentifiableQuickUploadResponse
): boolean {
  return upload.status === QUICK_UPLOAD_STATUS.proposalReady
}

export function isReceiptWorking(
  upload: IdentifiableQuickUploadResponse
): boolean {
  return (
    upload.status === QUICK_UPLOAD_STATUS.pending ||
    upload.status === QUICK_UPLOAD_STATUS.processing
  )
}

export function isReceiptFailed(
  upload: IdentifiableQuickUploadResponse
): boolean {
  return upload.status === QUICK_UPLOAD_STATUS.failed
}

export function quickUploadsQueryOptions(userId: UserId) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).ai.quickUploads.list(),
    staleTime: STALE_TIMES.short,
    fetch: async ({
      signal,
    }): Promise<readonly IdentifiableQuickUploadResponse[]> => {
      const response = await api(AIQuickUploadApiFactory).listQuickUploads(
        userId,
        { signal }
      )
      return response.data
    },
    meta: { errorContext: "Receipts could not be loaded" },
  })
}

export function useQuickUploads(userId: UserId) {
  return useQuery(quickUploadsQueryOptions(userId))
}

export function upsertQuickUpload(
  queryClient: QueryClient,
  userId: UserId,
  upload: IdentifiableQuickUploadResponse
): void {
  const listKey = queryKeys.user(userId).ai.quickUploads.list()
  queryClient.setQueryData<readonly IdentifiableQuickUploadResponse[]>(
    listKey,
    (previous) => {
      if (previous === undefined) return [upload]
      const index = previous.findIndex((entry) => entry.id === upload.id)
      if (index === -1) return [...previous, upload]
      return previous.map((entry) =>
        entry.id === upload.id ? { ...entry, ...upload } : entry
      )
    }
  )
}

export interface CreateQuickUploadVariables {
  readonly fileId: FileId
}

export function useCreateQuickUpload(userId: UserId) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: mutationKeys.user(userId).ai(),
    mutationFn: async (variables: CreateQuickUploadVariables) => {
      const response = await withNormalizedErrors(() =>
        api(AIQuickUploadApiFactory).createQuickUpload(userId, {
          file_id: variables.fileId,
        })
      )
      return response.data
    },
    onSuccess: (upload) => {
      upsertQuickUpload(queryClient, userId, upload)
    },
    meta: { errorContext: "That receipt could not be handed to Myra" },
  })
}

export interface RetryQuickUploadVariables {
  readonly quickUploadId: QuickUploadId
}

export function useRetryQuickUpload(userId: UserId) {
  const queryClient = useQueryClient()
  const listKey = queryKeys.user(userId).ai.quickUploads.list()

  return useMutation(
    optimisticMutationOptions<void, RetryQuickUploadVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).ai(),
      mutationFn: async (variables) => {
        await api(AIQuickUploadApiFactory).retryQuickUpload(
          userId,
          variables.quickUploadId
        )
      },
      updates: [
        {
          queryKey: listKey,
          apply: (client, variables) => {
            client.setQueryData<readonly IdentifiableQuickUploadResponse[]>(
              listKey,
              (previous) =>
                previous?.map((upload) =>
                  upload.id === variables.quickUploadId
                    ? { ...upload, status: QUICK_UPLOAD_STATUS.pending }
                    : upload
                )
            )
          },
        },
      ],
      meta: { errorContext: "That receipt could not be read again" },
    })
  )
}

export interface CompleteQuickUploadVariables {
  readonly quickUploadId: QuickUploadId
  readonly accepted: boolean
}

function withoutUpload(
  previous: readonly IdentifiableQuickUploadResponse[] | undefined,
  quickUploadId: QuickUploadId
): readonly IdentifiableQuickUploadResponse[] | undefined {
  if (previous === undefined) return previous
  return previous.filter((upload) => upload.id !== quickUploadId)
}

export function useCompleteQuickUpload(userId: UserId) {
  const queryClient = useQueryClient()
  const listKey = queryKeys.user(userId).ai.quickUploads.list()

  return useMutation(
    optimisticMutationOptions<void, CompleteQuickUploadVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).ai(),
      mutationFn: async (variables) => {
        await api(AIQuickUploadApiFactory).complete(
          userId,
          variables.quickUploadId,
          { accepted: variables.accepted }
        )
      },
      updates: [
        {
          queryKey: listKey,
          apply: (client, variables) => {
            client.setQueryData<readonly IdentifiableQuickUploadResponse[]>(
              listKey,
              (previous) => withoutUpload(previous, variables.quickUploadId)
            )
          },
        },
      ],
      invalidate: [
        queryKeys.user(userId).transactions.all(),
        queryKeys.user(userId).accounts.all(),
        queryKeys.user(userId).portfolio.all(),
      ],
      meta: { errorContext: "That receipt could not be discarded" },
    })
  )
}

export function quickUploadMatchesQueryOptions(
  userId: UserId,
  quickUploadId: QuickUploadId
) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).ai.quickUploads.matches(quickUploadId),
    staleTime: STALE_TIMES.short,
    fetch: async ({ signal }): Promise<GetQuickUploadMatchesResponse> => {
      const response = await api(
        AIQuickUploadApiFactory
      ).listQuickUploadMatches(userId, quickUploadId, { signal })
      return response.data
    },
    meta: {
      errorContext: "Ledger matches for this receipt could not be loaded",
    },
  })
}

export function useQuickUploadMatches(
  userId: UserId,
  quickUploadId: QuickUploadId
): readonly LedgerTransactionRow[] {
  const { data } = useQuery(
    quickUploadMatchesQueryOptions(userId, quickUploadId)
  )
  return useMemo(
    () =>
      data === undefined
        ? []
        : toTransactionRows(
            data.matches as RequiredIdentifiableTransaction[],
            toLookupIndex(data.lookup_tables)
          ),
    [data]
  )
}

export interface MergeQuickUploadVariables {
  readonly quickUploadId: QuickUploadId
  readonly request: MergeQuickUploadRequest
}

export function useMergeQuickUpload(userId: UserId) {
  const queryClient = useQueryClient()
  const user = queryKeys.user(userId)

  return useMutation(
    optimisticMutationOptions<void, MergeQuickUploadVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).ai(),
      mutationFn: async (variables) => {
        await api(AIQuickUploadApiFactory).mergeQuickUpload(
          userId,
          variables.quickUploadId,
          variables.request
        )
      },
      updates: [
        optimisticUpdate<
          readonly IdentifiableQuickUploadResponse[],
          MergeQuickUploadVariables
        >(user.ai.quickUploads.list(), (previous, variables) =>
          withoutUpload(previous, variables.quickUploadId)
        ),
      ],
      invalidate: [
        user.transactions.all(),
        user.accounts.all(),
        user.portfolio.all(),
      ],
      meta: { errorContext: "That receipt could not be merged" },
    })
  )
}

export interface AddReceiptVariables {
  readonly quickUploadId: QuickUploadId
  readonly receipt: Omit<MergeQuickUploadRequest, "transaction_id">
  readonly accountId: AccountId
  readonly assetId: AssetId
}

// Accepting a receipt only closes it on the server; the transaction is written here first,
// the way the mobile apps do it.
export function useAddReceipt(userId: UserId) {
  const queryClient = useQueryClient()
  const user = queryKeys.user(userId)

  return useMutation(
    optimisticMutationOptions<void, AddReceiptVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).ai(),
      mutationFn: async ({ quickUploadId, receipt, accountId, assetId }) => {
        const lines = receipt.lines.map((line): TransactionInput => ({
          type: "regular",
          date: receipt.date,
          category_id: line.category_id,
          description: line.description ?? receipt.description,
          entry: {
            account_id: accountId,
            asset_id: assetId,
            amount: line.amount,
          },
        }))
        const [only] = lines
        if (lines.length === 1 && only !== undefined) {
          await api(IndividualTransactionsApiFactory).addIndividualTransaction(
            userId,
            { transaction: only }
          )
        } else {
          await api(TransactionGroupsApiFactory).addTransactionGroup(userId, {
            description: receipt.description ?? "",
            category_id: receipt.category_id,
            date: receipt.date,
            transactions: lines,
          })
        }
        await api(AIQuickUploadApiFactory).complete(userId, quickUploadId, {
          accepted: true,
        })
      },
      updates: [
        optimisticUpdate<
          readonly IdentifiableQuickUploadResponse[],
          AddReceiptVariables
        >(user.ai.quickUploads.list(), (previous, variables) =>
          withoutUpload(previous, variables.quickUploadId)
        ),
      ],
      invalidate: [
        user.transactions.all(),
        user.accounts.all(),
        user.portfolio.all(),
      ],
      meta: { errorContext: "That receipt could not be added" },
    })
  )
}
