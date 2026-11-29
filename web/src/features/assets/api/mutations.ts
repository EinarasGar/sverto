import { useMutation, useQueryClient } from "@tanstack/react-query"

import type {
  AddAssetPairRequest,
  AddAssetRequest,
  UserAssetPairMetadata,
} from "@/api"
import { UserAssetsApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { AssetRef } from "@/lib/domain/refs"
import type { AssetId, UserId } from "@/lib/query"
import {
  mutationKeys,
  optimisticMutationOptions,
  optimisticUpdate,
  queryKeys,
} from "@/lib/query"

import type { Valuation } from "./valuation-steps"
import { valuationEditSteps } from "./valuation-steps"

export interface CreateCustomAssetVariables {
  body: AddAssetRequest
}

export interface DeleteCustomAssetVariables {
  assetId: AssetId
}

export interface AddAssetPairVariables {
  assetId: AssetId
  body: AddAssetPairRequest
}

export interface ValuationPair {
  assetId: AssetId
  referenceId: AssetId
}

export interface AddValuationVariables extends ValuationPair {
  valuation: Valuation
}

export interface EditValuationVariables extends ValuationPair {
  from: Valuation
  to: Valuation
}

export interface DeleteValuationVariables extends ValuationPair {
  date: number
}

export interface DeleteAssetPairVariables {
  assetId: AssetId
  referenceId: AssetId
}

export interface UpdateAssetExchangeVariables {
  assetId: AssetId
  referenceId: AssetId
  body: UserAssetPairMetadata
}

// A valuation is read back through the user's pair queries, the reference
// `/assets/{id}/converted` ones the price chart uses, every portfolio total, and the
// account and property figures built on them. Invalidating only the first leaves the
// asset page on the pre-edit price line.
function valuationScopes(userId: UserId) {
  const keys = queryKeys.user(userId)
  return [
    keys.assets.all(),
    keys.portfolio.all(),
    keys.accounts.all(),
    keys.properties.all(),
    queryKeys.reference.assets.all(),
  ]
}

export async function postValuation(
  userId: UserId,
  { assetId, referenceId }: ValuationPair,
  { date, value }: Valuation
) {
  await api(UserAssetsApiFactory).postCustomAssetRates(
    userId,
    assetId,
    referenceId,
    { rates: [{ date, rate: value }] }
  )
}

// Stored valuation times keep sub-second precision while the API speaks whole seconds, so
// the one-second window is what reaches the stored row.
export async function removeValuation(
  userId: UserId,
  { assetId, referenceId }: ValuationPair,
  date: number
) {
  await api(UserAssetsApiFactory).deleteAssetPairRates(
    userId,
    assetId,
    referenceId,
    date,
    date + 1
  )
}

export function useCreateCustomAsset(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<AssetRef, CreateCustomAssetVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ body }) => {
        const response = await api(UserAssetsApiFactory).postCustomAsset(
          userId,
          body
        )
        return {
          assetId: response.data.asset_id,
          ticker: response.data.ticker,
          name: response.data.name,
          assetTypeId: response.data.asset_type,
        }
      },
      updates: [],
      invalidate: [queryKeys.user(userId).assets.all()],
      meta: { errorContext: "The asset could not be created" },
    })
  )
}

export function useDeleteCustomAsset(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, DeleteCustomAssetVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ assetId }) => {
        await api(UserAssetsApiFactory).deleteAsset(userId, assetId)
      },
      updates: [
        optimisticUpdate<AssetRef[], DeleteCustomAssetVariables>(
          queryKeys.user(userId).assets.list(),
          (previous, { assetId }) =>
            previous?.filter((asset) => asset.assetId !== assetId)
        ),
      ],
      invalidate: [queryKeys.user(userId).portfolio.all()],
      meta: { errorContext: "The asset could not be deleted" },
    })
  )
}

export function useAddAssetPair(
  userId: UserId,
  { suppressGlobalError = false } = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, AddAssetPairVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ assetId, body }) => {
        await api(UserAssetsApiFactory).postAssetPair(userId, assetId, body)
      },
      updates: [],
      invalidate: valuationScopes(userId),
      meta: {
        errorContext: "The pricing asset could not be added",
        suppressGlobalError,
      },
    })
  )
}

export function useDeleteAssetPair(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, DeleteAssetPairVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ assetId, referenceId }) => {
        await api(UserAssetsApiFactory).deleteAssetPair(
          userId,
          assetId,
          referenceId
        )
      },
      updates: [],
      invalidate: valuationScopes(userId),
      meta: { errorContext: "The pricing asset could not be removed" },
    })
  )
}

export async function moveValuation(
  userId: UserId,
  pair: ValuationPair,
  from: Valuation,
  to: Valuation
) {
  for (const step of valuationEditSteps(from, to)) {
    if (step.kind === "add") await postValuation(userId, pair, step.valuation)
    else await removeValuation(userId, pair, step.date)
  }
}

export interface ValuationMutationOptions {
  suppressGlobalError?: boolean
}

export function useAddValuation(
  userId: UserId,
  { suppressGlobalError = false }: ValuationMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, AddValuationVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ valuation, ...pair }) => {
        await postValuation(userId, pair, valuation)
      },
      updates: [],
      invalidate: valuationScopes(userId),
      meta: {
        errorContext: "The valuation could not be saved",
        suppressGlobalError,
      },
    })
  )
}

export function useEditValuation(
  userId: UserId,
  { suppressGlobalError = false }: ValuationMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, EditValuationVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ from, to, ...pair }) => {
        await moveValuation(userId, pair, from, to)
      },
      updates: [],
      invalidate: valuationScopes(userId),
      meta: {
        errorContext: "The valuation could not be saved",
        suppressGlobalError,
      },
    })
  )
}

export function useDeleteValuation(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, DeleteValuationVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ date, ...pair }) => {
        await removeValuation(userId, pair, date)
      },
      updates: [],
      invalidate: valuationScopes(userId),
      meta: { errorContext: "The valuation could not be deleted" },
    })
  )
}

export function useUpdateAssetExchange(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, UpdateAssetExchangeVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).assets(),
      mutationFn: async ({ assetId, referenceId, body }) => {
        await api(UserAssetsApiFactory).putCustomAssetPair(
          userId,
          assetId,
          referenceId,
          body
        )
      },
      updates: [],
      invalidate: [queryKeys.user(userId).assets.all()],
      meta: { errorContext: "The source could not be saved" },
    })
  )
}
