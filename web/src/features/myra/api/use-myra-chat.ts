import { useCallback, useEffect, useRef, useState } from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"

import { AIConversationsApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { NormalizedRateLimitedError } from "@/lib/errors"
import { isAiFeaturesDisabled, normalizeError } from "@/lib/errors"
import {
  queryKeys,
  withNormalizedErrors,
  type ConversationId,
} from "@/lib/query"

import { buildTranscript, transcriptTail } from "./history"
import {
  conversationMessagesQueryOptions,
  useConversationMessages,
} from "./queries"
import { streamChatTurn, type ChatTurnRequest } from "./stream"
import {
  applyChatEvent,
  decideProposals,
  dropTrailingErrors,
  failRunningTools,
} from "./transcript"
import type { ChatPart, ChatTurn } from "./types"

export interface ChatAttachment {
  readonly fileId: string
  readonly name: string
}

export interface MyraChat {
  readonly turns: readonly ChatTurn[]
  readonly isStreaming: boolean
  readonly isLoadingHistory: boolean
  readonly historyFailed: boolean
  readonly rateLimit: NormalizedRateLimitedError | null
  // Resolves false when the message was refused and taken back out of the thread.
  send: (
    message: string,
    attachments?: readonly ChatAttachment[]
  ) => Promise<boolean>
  respond: (
    toolCallIds: readonly string[],
    approved: boolean
  ) => Promise<unknown>
  retry: () => Promise<unknown>
  stop: () => void
  reset: () => void
  refetchHistory: () => void
}

interface TranscriptState {
  readonly conversationId: ConversationId | null
  readonly hydrated: boolean
  // A chat created by the first message, until the address names it.
  readonly awaitingAddress: boolean
  readonly turns: readonly ChatTurn[]
}

function emptyTranscript(
  conversationId: ConversationId | null
): TranscriptState {
  return {
    conversationId,
    hydrated: conversationId === null,
    awaitingAddress: false,
    turns: [],
  }
}

let turnCounter = 0

function nextTurnId(prefix: string): string {
  turnCounter += 1
  return `${prefix}-${String(turnCounter)}`
}

function fetchMessages(
  queryClient: QueryClient,
  userId: string,
  conversationId: ConversationId
) {
  return queryClient.fetchQuery({
    ...conversationMessagesQueryOptions(userId, conversationId),
    staleTime: 0,
  })
}

function hydrate(
  messages: Parameters<typeof buildTranscript>[0]
): readonly ChatTurn[] {
  const restored = buildTranscript(messages)
  const tail = transcriptTail(messages)
  return tail.interrupted && !tail.awaitingApproval
    ? withInterruptionNote(restored)
    : restored
}

export function useMyraChat(
  userId: string,
  conversationId: ConversationId | null,
  onConversationCreated: (conversationId: ConversationId) => void
): MyraChat {
  const queryClient = useQueryClient()
  const [transcript, setTranscript] = useState<TranscriptState>(() =>
    emptyTranscript(conversationId)
  )
  const [isStreaming, setIsStreaming] = useState(false)
  const [rateLimit, setRateLimit] = useState<NormalizedRateLimitedError | null>(
    null
  )
  const abortRef = useRef<AbortController | null>(null)
  const streamingFor = useRef<ConversationId | null>(null)

  const history = useConversationMessages(userId, conversationId)
  const historyData = history.data

  if (transcript.conversationId !== conversationId) {
    if (!(transcript.awaitingAddress && conversationId === null)) {
      setTranscript(emptyTranscript(conversationId))
      setRateLimit(null)
    }
  } else if (transcript.awaitingAddress) {
    setTranscript((previous) => ({ ...previous, awaitingAddress: false }))
  } else if (
    !transcript.hydrated &&
    historyData !== undefined &&
    // A chat left mid-answer is refetched on return; the copy in the cache is short.
    !history.isFetching
  ) {
    setTranscript((previous) => ({
      ...previous,
      hydrated: true,
      turns: hydrate(historyData),
    }))
  }

  useEffect(() => {
    if (
      streamingFor.current !== null &&
      streamingFor.current !== conversationId
    ) {
      abortRef.current?.abort()
    }
  }, [conversationId])

  const turns = transcript.turns

  const setTurns = useCallback(
    (update: (previous: readonly ChatTurn[]) => readonly ChatTurn[]) => {
      setTranscript((previous) => ({
        ...previous,
        turns: update(previous.turns),
      }))
    },
    []
  )

  const patchLastTurn = useCallback(
    (update: (parts: readonly ChatPart[]) => readonly ChatPart[]) => {
      setTurns((previous) => {
        const last = previous[previous.length - 1]
        if (last === undefined) return previous
        return [
          ...previous.slice(0, -1),
          { ...last, parts: update(last.parts) },
        ]
      })
    },
    [setTurns]
  )

  const invalidateAfterTurn = useCallback(
    (messagesAreFresh: boolean) => {
      const keys = queryKeys.user(userId)
      for (const key of [
        keys.transactions.all(),
        keys.portfolio.all(),
        keys.accounts.all(),
        keys.assets.all(),
        messagesAreFresh
          ? keys.ai.conversations.list()
          : keys.ai.conversations.all(),
        keys.ai.usage(),
      ]) {
        void queryClient.invalidateQueries({ queryKey: key })
      }
    },
    [queryClient, userId]
  )

  // The live stream can lose text when the server sends faster than it is read, so a
  // finished answer is replaced by the stored one, which is whole.
  const adoptStoredAnswer = useCallback(
    async (id: ConversationId): Promise<boolean> => {
      let messages: Awaited<ReturnType<typeof fetchMessages>>
      try {
        messages = await fetchMessages(queryClient, userId, id)
      } catch {
        return false
      }
      const tail = transcriptTail(messages)
      if (tail.interrupted && !tail.awaitingApproval) return true
      const stored = buildTranscript(messages)
      const answer = stored[stored.length - 1]
      setTranscript((previous) => {
        const live = previous.turns[previous.turns.length - 1]
        if (
          previous.conversationId !== id ||
          previous.turns.length !== stored.length ||
          answer?.role !== "assistant" ||
          live?.role !== "assistant" ||
          live.parts.some((part) => part.kind === "error")
        ) {
          return previous
        }
        return {
          ...previous,
          turns: [...previous.turns.slice(0, -1), { ...answer, id: live.id }],
        }
      })
      return true
    },
    [queryClient, userId]
  )

  const activeId = transcript.conversationId
  const ensureConversation = useCallback(async (): Promise<ConversationId> => {
    if (activeId !== null) return activeId
    const created = await withNormalizedErrors(async () => {
      const response = await api(AIConversationsApiFactory).createConversation(
        userId
      )
      return response.data.id
    })
    setTranscript((previous) => ({
      ...previous,
      conversationId: created,
      hydrated: true,
      awaitingAddress: true,
    }))
    onConversationCreated(created)
    return created
  }, [activeId, onConversationCreated, userId])

  const run = useCallback(
    async (
      request: ChatTurnRequest,
      optimisticTurns: number
    ): Promise<boolean> => {
      const controller = new AbortController()
      abortRef.current = controller
      setIsStreaming(true)
      setRateLimit(null)
      let messagesAreFresh = false

      try {
        const id = await ensureConversation()
        streamingFor.current = id
        await streamChatTurn({
          userId,
          conversationId: id,
          request,
          signal: controller.signal,
          onEvent: (event) => {
            patchLastTurn((parts) => applyChatEvent(parts, event, Date.now()))
          },
        })
        if (!controller.signal.aborted) {
          messagesAreFresh = await adoptStoredAnswer(id)
        }
      } catch (error) {
        const normalized = normalizeError(error)
        if (isAiFeaturesDisabled(normalized)) {
          if (request.kind === "message") {
            setTurns((previous) => previous.slice(0, -optimisticTurns))
          } else if (request.kind === "approval") {
            const ids = request.approvals.map((entry) => entry.tool_call_id)
            setTurns((previous) =>
              previous.map((turn) => ({
                ...turn,
                parts: decideProposals(turn.parts, ids, "pending"),
              }))
            )
          } else {
            patchLastTurn((parts) => [
              ...parts,
              { kind: "error", error: normalized, retryable: true },
            ])
          }
          throw normalized
        }
        if (normalized.kind === "canceled") {
          patchLastTurn(failRunningTools)
        } else if (
          normalized.kind === "rateLimited" &&
          request.kind === "message" &&
          optimisticTurns > 0
        ) {
          setRateLimit(normalized)
          setTurns((previous) => previous.slice(0, -optimisticTurns))
          return false
        } else if (normalized.kind === "rateLimited") {
          setRateLimit(normalized)
          patchLastTurn(failRunningTools)
        } else if (normalized.kind === "conflict" && request.kind === "retry") {
          patchLastTurn(failRunningTools)
        } else {
          patchLastTurn((parts) => [
            ...failRunningTools(parts),
            {
              kind: "error",
              error: normalized,
              retryable: normalized.kind !== "validation",
            },
          ])
        }
      } finally {
        patchLastTurn(failRunningTools)
        setIsStreaming(false)
        abortRef.current = null
        streamingFor.current = null
        invalidateAfterTurn(messagesAreFresh)
      }
      return true
    },
    [
      adoptStoredAnswer,
      ensureConversation,
      invalidateAfterTurn,
      patchLastTurn,
      setTurns,
      userId,
    ]
  )

  const send = useCallback(
    (message: string, attachments: readonly ChatAttachment[] = []) => {
      const text = message.trim()
      if ((text === "" && attachments.length === 0) || isStreaming) {
        return Promise.resolve(true)
      }
      const at = Date.now()
      setTurns((previous) => [
        ...previous,
        {
          id: nextTurnId("user"),
          role: "user",
          parts: [
            ...attachments.map((attachment): ChatPart => ({
              kind: "file",
              fileId: attachment.fileId,
              name: attachment.name,
            })),
            ...(text === "" ? [] : [{ kind: "text" as const, text }]),
          ],
          at,
        },
        {
          id: nextTurnId("assistant"),
          role: "assistant",
          parts: [],
          at,
        },
      ])
      return run(
        {
          kind: "message",
          message: text,
          fileIds: attachments.map((attachment) => attachment.fileId),
        },
        2
      )
    },
    [isStreaming, run, setTurns]
  )

  const respond = useCallback(
    (toolCallIds: readonly string[], approved: boolean) => {
      if (isStreaming || toolCallIds.length === 0) return Promise.resolve()
      setTurns((previous) =>
        previous.map((turn) => ({
          ...turn,
          parts: decideProposals(
            turn.parts,
            toolCallIds,
            approved ? "approved" : "denied"
          ),
        }))
      )
      return run(
        {
          kind: "approval",
          approvals: toolCallIds.map((id) => ({
            tool_call_id: id,
            approved,
          })),
        },
        0
      )
    },
    [isStreaming, run, setTurns]
  )

  const retry = useCallback(() => {
    if (isStreaming || activeId === null) return Promise.resolve()
    setTurns((previous) => {
      const last = previous[previous.length - 1]
      if (last?.role === "assistant") {
        return [
          ...previous.slice(0, -1),
          { ...last, parts: dropTrailingErrors(last.parts) },
        ]
      }
      return [
        ...previous,
        {
          id: nextTurnId("assistant"),
          role: "assistant",
          parts: [],
          at: Date.now(),
        },
      ]
    })
    return run({ kind: "retry" }, 0)
  }, [activeId, isStreaming, run, setTurns])

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setTranscript(emptyTranscript(null))
    setRateLimit(null)
  }, [])

  const { refetch: refetchMessages } = history
  const refetchHistory = useCallback(() => {
    void refetchMessages()
  }, [refetchMessages])

  const awaitingHistory = conversationId !== null && !transcript.hydrated

  return {
    turns,
    isStreaming,
    isLoadingHistory: awaitingHistory && !history.isError,
    historyFailed: awaitingHistory && history.isError,
    rateLimit,
    send,
    respond,
    retry,
    stop,
    reset,
    refetchHistory,
  }
}

function withInterruptionNote(turns: readonly ChatTurn[]): readonly ChatTurn[] {
  const last = turns[turns.length - 1]
  const note: ChatPart = { kind: "error", error: null, retryable: true }
  if (last?.role === "assistant") {
    return [...turns.slice(0, -1), { ...last, parts: [...last.parts, note] }]
  }
  return [
    ...turns,
    {
      id: nextTurnId("assistant"),
      role: "assistant",
      parts: [note],
      at: Date.now(),
    },
  ]
}
