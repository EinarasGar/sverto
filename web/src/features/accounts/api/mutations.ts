import {
  partialMatchKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import type { UpdateAccount } from "@/api"
import { AccountsApiFactory } from "@/api"
import { api } from "@/lib/api"
import {
  ACCOUNT_CLASS_LABELS,
  ACCOUNT_CLASS_ORDER,
  classifyAccountType,
  isJointAccount,
  isLiabilityClass,
  isLiquidAccountType,
  ownershipSharePercent,
} from "@/lib/domain/accounts"
import type { AccountId, UserId } from "@/lib/query"
import {
  mutationKeys,
  optimisticMutationOptions,
  queryKeys,
  withNormalizedErrors,
} from "@/lib/query"

import type { AccountDetail, AccountSummary, AccountsView } from "./accounts"
import { compareAccounts } from "./accounts"

export const PENDING_ACCOUNT_ID = "pending-account"

export interface CreateAccountVariables {
  body: UpdateAccount
}

export interface UpdateAccountVariables {
  body: UpdateAccount
}

export interface DeleteAccountVariables {
  accountId: AccountId
}

export interface SetAccountHiddenVariables {
  accountId: AccountId
  hidden: boolean
}

function accountInvalidations(userId: UserId) {
  const keys = queryKeys.user(userId)
  return [keys.accounts.all(), keys.portfolio.all(), keys.properties.all()]
}

function summaryFrom(
  view: AccountsView,
  accountId: string,
  body: UpdateAccount,
  previous: AccountSummary | undefined
): AccountSummary {
  const option = view.accountTypes.find((type) => type.id === body.account_type)
  const type = { id: body.account_type, name: option?.name ?? null }
  const accountClass = option?.accountClass ?? classifyAccountType(type)
  const liquidity = view.liquidityTypes.find(
    (entry) => entry.id === body.liquidity_type
  )

  return {
    accountId,
    name: body.name,
    accountTypeId: body.account_type,
    accountTypeName: option?.name ?? null,
    accountClass,
    isLiquid: option?.isLiquid ?? isLiquidAccountType(type),
    isLiability: option?.isLiability ?? isLiabilityClass(accountClass),
    liquidityTypeId: body.liquidity_type,
    liquidityTypeName: liquidity?.name ?? null,
    ownershipShare: body.ownership_share,
    ownershipSharePercent: ownershipSharePercent(body.ownership_share),
    isJoint: isJointAccount(body.ownership_share),
    suggestedCurrencyAssetId: previous?.suggestedCurrencyAssetId ?? null,
    suggestedCurrency: previous?.suggestedCurrency ?? null,
    hidden: previous?.hidden ?? false,
  }
}

export function withAccounts(
  view: AccountsView,
  accounts: readonly AccountSummary[]
): AccountsView {
  const sorted = [...accounts].sort(compareAccounts)
  const byId: Record<string, AccountSummary | undefined> = {}
  for (const account of sorted) byId[account.accountId] = account

  return {
    ...view,
    accounts: sorted,
    byId,
    groups: ACCOUNT_CLASS_ORDER.map((accountClass) => ({
      accountClass,
      label: ACCOUNT_CLASS_LABELS[accountClass],
      accounts: sorted.filter(
        (account) => account.accountClass === accountClass
      ),
    })),
    count: sorted.length,
    jointCount: sorted.filter((account) => account.isJoint).length,
  }
}

function listKey(userId: UserId) {
  return queryKeys.user(userId).accounts.list()
}

export interface AccountMutationOptions {
  suppressGlobalError?: boolean
}

export function useCreateAccount(
  userId: UserId,
  { suppressGlobalError = false }: AccountMutationOptions = {}
) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<AccountId, CreateAccountVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).accounts(),
      mutationFn: async ({ body }) => {
        const response = await api(AccountsApiFactory).addAccount(userId, body)
        return response.data.account_id
      },
      updates: [
        {
          queryKey: listKey(userId),
          apply: (client, { body }) => {
            client.setQueryData<AccountsView>(listKey(userId), (previous) =>
              previous === undefined
                ? previous
                : withAccounts(previous, [
                    ...previous.accounts,
                    summaryFrom(previous, PENDING_ACCOUNT_ID, body, undefined),
                  ])
            )
          },
        },
      ],
      invalidate: accountInvalidations(userId),
      meta: {
        errorContext: "The account could not be created",
        suppressGlobalError,
      },
    })
  )
}

export function useUpdateAccount(
  userId: UserId,
  accountId: AccountId | null,
  { suppressGlobalError = false }: AccountMutationOptions = {}
) {
  const queryClient = useQueryClient()
  const detailKey = queryKeys
    .user(userId)
    .accounts.detail(accountId ?? PENDING_ACCOUNT_ID)

  return useMutation(
    optimisticMutationOptions<void, UpdateAccountVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).accounts(),
      mutationFn: async ({ body }) => {
        if (accountId === null) throw new Error("No account is being edited")
        await api(AccountsApiFactory).updateAccount(accountId, userId, body)
      },
      updates: [
        {
          queryKey: listKey(userId),
          apply: (client, { body }) => {
            client.setQueryData<AccountsView>(listKey(userId), (previous) =>
              previous === undefined
                ? previous
                : withAccounts(
                    previous,
                    previous.accounts.map((account) =>
                      account.accountId === accountId
                        ? summaryFrom(
                            previous,
                            account.accountId,
                            body,
                            account
                          )
                        : account
                    )
                  )
            )
          },
        },
        {
          queryKey: detailKey,
          apply: (client, { body }) => {
            client.setQueryData<AccountDetail>(detailKey, (previous) => {
              if (previous === undefined) return previous
              const type = { id: body.account_type, name: null }
              const accountClass = classifyAccountType(type)
              return {
                ...previous,
                name: body.name,
                accountTypeId: body.account_type,
                accountClass,
                isLiquid: isLiquidAccountType(type),
                isLiability: isLiabilityClass(accountClass),
                liquidityTypeId: body.liquidity_type,
                ownershipShare: body.ownership_share,
                ownershipSharePercent: ownershipSharePercent(
                  body.ownership_share
                ),
                isJoint: isJointAccount(body.ownership_share),
                identifiers: body.identifiers ?? [],
              }
            })
          },
        },
      ],
      invalidate: accountInvalidations(userId),
      meta: {
        errorContext: "The account could not be saved",
        suppressGlobalError,
      },
    })
  )
}

export function useSetAccountHidden(userId: UserId) {
  const queryClient = useQueryClient()
  const keys = queryKeys.user(userId)
  return useMutation(
    optimisticMutationOptions<void, SetAccountHiddenVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).accounts(),
      mutationFn: async ({ accountId, hidden }) => {
        await api(AccountsApiFactory).setAccountHidden(userId, accountId, {
          hidden,
        })
      },
      updates: [
        {
          queryKey: listKey(userId),
          apply: (client, { accountId, hidden }) => {
            client.setQueryData<AccountsView>(listKey(userId), (previous) =>
              previous === undefined
                ? previous
                : withAccounts(
                    previous,
                    previous.accounts.map((account) =>
                      account.accountId === accountId
                        ? { ...account, hidden }
                        : account
                    )
                  )
            )
          },
        },
      ],
      invalidate: [keys.accounts.all(), keys.properties.all()],
      meta: { errorContext: "The account could not be updated" },
    })
  )
}

export function useDeleteAccount(userId: UserId) {
  const queryClient = useQueryClient()
  const keys = queryKeys.user(userId)
  return useMutation({
    mutationKey: mutationKeys.user(userId).accounts(),
    mutationFn: ({ accountId }: DeleteAccountVariables) =>
      withNormalizedErrors(async () => {
        await api(AccountsApiFactory).deleteAccount(accountId, userId)
      }),
    onSuccess: (_data, { accountId }) => {
      const deleted = keys.accounts.detail(accountId)
      void queryClient.invalidateQueries({
        queryKey: keys.accounts.all(),
        predicate: (query) => !partialMatchKey(query.queryKey, deleted),
      })
      for (const queryKey of [
        keys.portfolio.all(),
        keys.properties.all(),
        keys.transactions.all(),
        keys.connectors.all(),
        keys.assets.all(),
        queryKeys.reference.assets.all(),
      ]) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
    meta: { errorContext: "The account could not be deleted" },
  })
}
