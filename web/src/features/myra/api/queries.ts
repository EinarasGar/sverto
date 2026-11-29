import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type {
  IdentifiableConversationResponse,
  IdentifiableMessageResponse,
} from "@/api"
import { AIConversationsApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { NormalizedError } from "@/lib/errors"
import {
  apiQueryOptions,
  mutationKeys,
  queryKeys,
  STALE_TIMES,
  withNormalizedErrors,
  type ConversationId,
  type UserId,
} from "@/lib/query"
import type { AiUsageView } from "@/features/settings/api"
import { aiUsageQueryOptions } from "@/features/settings/api"

export interface ConversationSummary {
  readonly id: string
  readonly title: string | null
  readonly updatedAt: number
}

export interface ConversationGroup {
  readonly label: string
  readonly items: readonly ConversationSummary[]
}

export function conversationsQueryOptions(userId: UserId) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).ai.conversations.list(),
    staleTime: STALE_TIMES.short,
    fetch: async ({ signal }): Promise<readonly ConversationSummary[]> => {
      const response = await api(AIConversationsApiFactory).listConversations(
        userId,
        { signal }
      )
      return response.data.map(toConversationSummary)
    },
    meta: { errorContext: "Your chats could not be loaded" },
  })
}

export function conversationMessagesQueryOptions(
  userId: UserId,
  conversationId: ConversationId | null
) {
  return apiQueryOptions({
    queryKey: queryKeys
      .user(userId)
      .ai.conversations.messages(conversationId ?? ""),
    staleTime: STALE_TIMES.short,
    enabled: conversationId !== null,
    fetch: async ({
      signal,
    }): Promise<readonly IdentifiableMessageResponse[]> => {
      if (conversationId === null) return []
      const response = await api(AIConversationsApiFactory).getMessages(
        userId,
        conversationId,
        { signal }
      )
      return response.data
    },
    meta: { errorContext: "This chat could not be loaded" },
  })
}

export interface UsageWindow {
  readonly label: string
  readonly usedShare: number | null
}

export interface UsageView {
  readonly windows: readonly UsageWindow[]
}

export function useConversations(userId: UserId) {
  return useQuery(conversationsQueryOptions(userId))
}

export function useConversationMessages(
  userId: UserId,
  conversationId: ConversationId | null
) {
  return useQuery(conversationMessagesQueryOptions(userId, conversationId))
}

export function useDeleteConversation(userId: UserId) {
  const queryClient = useQueryClient()
  const listKey = queryKeys.user(userId).ai.conversations.list()

  return useMutation<void, NormalizedError, ConversationId>({
    mutationKey: mutationKeys.user(userId).ai(),
    meta: { errorContext: "This chat could not be deleted" },
    mutationFn: (conversationId) =>
      withNormalizedErrors(async () => {
        await api(AIConversationsApiFactory).deleteConversation(
          userId,
          conversationId
        )
      }),
    onSuccess: (_data, conversationId) => {
      queryClient.setQueryData<readonly ConversationSummary[]>(
        listKey,
        (previous) =>
          previous?.filter((conversation) => conversation.id !== conversationId)
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKey }),
  })
}

export function useAiUsage(userId: UserId) {
  return useQuery({ ...aiUsageQueryOptions(userId), select: toUsageView })
}

export function groupConversations(
  conversations: readonly ConversationSummary[],
  now: number
): readonly ConversationGroup[] {
  const day = 24 * 60 * 60 * 1000
  const buckets: {
    label: string
    within: number
    items: ConversationSummary[]
  }[] = [
    { label: "Today", within: day, items: [] },
    { label: "This week", within: 7 * day, items: [] },
    { label: "This month", within: 30 * day, items: [] },
    { label: "Earlier", within: Number.POSITIVE_INFINITY, items: [] },
  ]

  for (const conversation of [...conversations].sort(
    (a, b) => b.updatedAt - a.updatedAt
  )) {
    const age = now - conversation.updatedAt
    const bucket = buckets.find((candidate) => age < candidate.within)
    bucket?.items.push(conversation)
  }

  return buckets.filter((bucket) => bucket.items.length > 0)
}

function toConversationSummary(
  raw: IdentifiableConversationResponse
): ConversationSummary {
  const title = raw.title?.trim()
  return {
    id: raw.id,
    title: title === undefined || title === "" ? null : title,
    updatedAt: Date.parse(raw.updated_at),
  }
}

function toUsageView(view: AiUsageView): UsageView {
  return {
    windows: view.windows.map((window) => {
      const used = window.input.used + window.output.used
      const limit = window.input.limit + window.output.limit
      return {
        label: window.label,
        usedShare: limit > 0 ? used / limit : null,
      }
    }),
  }
}
