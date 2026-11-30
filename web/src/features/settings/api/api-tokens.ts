import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"

import type { CreateApiTokenResponse, IdentifiableApiToken } from "@/api"
import { APITokensApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { UserId } from "@/lib/query"
import {
  apiQueryOptions,
  mutationKeys,
  optimisticMutationOptions,
  optimisticUpdate,
  queryKeys,
} from "@/lib/query"

export interface CreateApiTokenVariables {
  name: string
}

export interface RevokeApiTokenVariables {
  tokenId: string
}

export function apiTokensQueryOptions(userId: UserId) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).apiTokens.list(),
    fetch: async ({ signal }): Promise<IdentifiableApiToken[]> => {
      const response = await api(APITokensApiFactory).listApiTokens(userId, {
        signal,
      })
      return response.data.api_tokens
    },
    meta: { errorContext: "Your API tokens could not be loaded" },
  })
}

export function useApiTokensSuspense(userId: UserId): IdentifiableApiToken[] {
  return useSuspenseQuery(apiTokensQueryOptions(userId)).data
}

export function useCreateApiToken(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation({
    ...optimisticMutationOptions<
      CreateApiTokenResponse,
      CreateApiTokenVariables
    >({
      queryClient,
      mutationKey: mutationKeys.user(userId).apiTokens(),
      mutationFn: async ({ name }) => {
        const response = await api(APITokensApiFactory).createApiToken(userId, {
          name,
        })
        return response.data
      },
      updates: [],
      invalidate: [queryKeys.user(userId).apiTokens.list()],
      meta: { errorContext: "The API token could not be created" },
    }),
    // The response carries the secret, so the mutation cache drops it once the dialog lets go.
    gcTime: 0,
  })
}

export function useRevokeApiToken(userId: UserId) {
  const queryClient = useQueryClient()
  return useMutation(
    optimisticMutationOptions<void, RevokeApiTokenVariables>({
      queryClient,
      mutationKey: mutationKeys.user(userId).apiTokens(),
      mutationFn: async ({ tokenId }) => {
        await api(APITokensApiFactory).deleteApiToken(userId, tokenId)
      },
      updates: [
        optimisticUpdate<IdentifiableApiToken[], RevokeApiTokenVariables>(
          queryKeys.user(userId).apiTokens.list(),
          (previous, { tokenId }) =>
            previous?.filter((token) => token.id !== tokenId)
        ),
      ],
      meta: { errorContext: "The API token could not be revoked" },
    })
  )
}
