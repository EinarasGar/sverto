import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { CreatePropertyRequest, UpdateProperty } from "@/api"
import {
  IndividualTransactionsApiFactory,
  PropertiesApiFactory,
  UserAssetsApiFactory,
} from "@/api"
import { moveValuation } from "@/features/assets/api"
import { transactionDetailQueryOptions } from "@/features/transactions/api"
import { api } from "@/lib/api"
import type { AccountId, AssetId, PropertyId, UserId } from "@/lib/query"
import { mutationKeys, optimisticMutationOptions, queryKeys } from "@/lib/query"

import { fetchPropertyPurchase } from "./purchase"

export interface CreatePropertyVariables {
  body: CreatePropertyRequest
}

export interface UpdatePropertyVariables {
  propertyId: PropertyId
  body: UpdateProperty
}

export interface PropertyLoanVariables {
  propertyId: PropertyId
  accountId: AccountId
}

export interface PropertyValuationPair {
  assetId: AssetId
  currencyAssetId: AssetId
}

export interface SetPropertyPurchaseDateVariables extends PropertyValuationPair {
  accountId: AccountId
  date: number
}

export interface PropertyMutationOptions {
  suppressGlobalError?: boolean
}

function propertyInvalidations(userId: UserId) {
  const keys = queryKeys.user(userId)
  return [
    keys.properties.all(),
    keys.accounts.all(),
    keys.portfolio.all(),
    keys.assets.all(),
    queryKeys.reference.assets.all(),
  ]
}

export function useCreateProperty(
  userId: UserId,
  { suppressGlobalError = false }: PropertyMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<PropertyId, CreatePropertyVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).properties(),
      mutationFn: async ({ body }) => {
        const response = await api(PropertiesApiFactory).createProperty(
          userId,
          body
        )
        return response.data.property_id
      },
      updates: [],
      invalidate: [
        ...propertyInvalidations(userId),
        queryKeys.user(userId).transactions.all(),
      ],
      meta: {
        errorContext: "The property could not be added",
        suppressGlobalError,
      },
    })
  )
}

export function useUpdateProperty(
  userId: UserId,
  { suppressGlobalError = false }: PropertyMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, UpdatePropertyVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).properties(),
      mutationFn: async ({ propertyId, body }) => {
        await api(PropertiesApiFactory).updateProperty(userId, propertyId, body)
      },
      updates: [],
      invalidate: propertyInvalidations(userId),
      meta: {
        errorContext: "The property could not be saved",
        suppressGlobalError,
      },
    })
  )
}

export function useLinkPropertyLoan(
  userId: UserId,
  { suppressGlobalError = false }: PropertyMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, PropertyLoanVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).properties(),
      mutationFn: async ({ propertyId, accountId }) => {
        await api(PropertiesApiFactory).linkPropertyLoan(
          accountId,
          userId,
          propertyId
        )
      },
      updates: [],
      invalidate: propertyInvalidations(userId),
      meta: {
        errorContext: "The loan could not be linked",
        suppressGlobalError,
      },
    })
  )
}

export function useUnlinkPropertyLoan(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, PropertyLoanVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).properties(),
      mutationFn: async ({ propertyId, accountId }) => {
        await api(PropertiesApiFactory).unlinkPropertyLoan(
          accountId,
          userId,
          propertyId
        )
      },
      updates: [],
      invalidate: propertyInvalidations(userId),
      meta: { errorContext: "The loan could not be unlinked" },
    })
  )
}

export function useSetPropertyPurchaseDate(
  userId: UserId,
  { suppressGlobalError = false }: PropertyMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, SetPropertyPurchaseDateVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).properties(),
      mutationFn: async ({ accountId, date, ...pair }) => {
        const purchase = await fetchPropertyPurchase(
          userId,
          accountId,
          pair.assetId
        )
        if (purchase === null) {
          throw new Error("The purchase transaction could not be found.")
        }
        const { transaction } = await queryClient.fetchQuery({
          ...transactionDetailQueryOptions({
            userId,
            transactionId: purchase.transactionId,
          }),
          staleTime: 0,
        })
        await api(
          IndividualTransactionsApiFactory
        ).updateAnExistingIndividualTransaction(
          userId,
          purchase.transactionId,
          { transaction: { ...transaction, date } }
        )

        const rates = await api(UserAssetsApiFactory).getUserAssetPairRates(
          userId,
          pair.assetId,
          pair.currencyAssetId,
          "all"
        )
        const valuation = rates.data.rates.find(
          (rate) => rate.date === transaction.date
        )
        if (valuation === undefined || transaction.date === date) return
        await moveValuation(
          userId,
          { assetId: pair.assetId, referenceId: pair.currencyAssetId },
          { date: transaction.date, value: valuation.rate },
          { date, value: valuation.rate }
        )
      },
      updates: [],
      invalidate: [
        ...propertyInvalidations(userId),
        queryKeys.user(userId).transactions.all(),
      ],
      meta: {
        errorContext: "The purchase date could not be saved",
        suppressGlobalError,
      },
    })
  )
}
