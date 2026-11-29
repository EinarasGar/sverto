import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  createScrollAreaController,
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area"
import { ArrowDownIcon, SquarePenIcon } from "lucide-react"

import { useUserId } from "@/auth"
import type { ConversationId } from "@/lib/query"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import { useShellWidth } from "@/components/layout/breakpoints"
import { RateLimitBanner } from "@/components/layout/error-states"
import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/primitives"
import { ErrorState } from "@/components/states"
import { useAiFeaturesGate } from "@/features/ai-features"

import {
  useAiUsage,
  useConversations,
  useDeleteConversation,
  useMyraChat,
  type ChatAttachment,
} from "./api"
import { ChatEmptyState, QuotaNote } from "./components/chat-header"
import { Composer } from "./components/composer"
import { ConversationList } from "./components/conversation-list"
import { Spinner } from "./components/spinner"
import { TurnView } from "./components/turn-view"
import {
  CHAT_FAILED,
  CHATS,
  JUMP_TO_LATEST,
  LOADING_CHAT,
  MYRA_TITLE,
  NEW_CHAT,
  TRANSCRIPT_LABEL,
  TRY_AGAIN,
} from "./copy"

export interface MyraScreenProps {
  conversationId: ConversationId | null
  onConversationChange: (
    conversationId: ConversationId | null,
    options?: { replace: boolean }
  ) => void
  ask?: string | undefined
  onAskConsumed?: () => void
}

export function MyraScreen({
  conversationId,
  onConversationChange,
  ask,
  onAskConsumed,
}: MyraScreenProps) {
  const userId = useUserId()
  const width = useShellWidth()
  const onConversationCreated = useCallback(
    (created: ConversationId) => {
      onConversationChange(created, { replace: true })
    },
    [onConversationChange]
  )
  const chat = useMyraChat(userId, conversationId, onConversationCreated)
  const conversations = useConversations(userId)
  const deleteConversation = useDeleteConversation(userId)
  const usage = useAiUsage(userId)
  const {
    requireAiConsent,
    runWithAiConsent,
    dialog: aiFeaturesDialog,
  } = useAiFeaturesGate(userId)

  const [draft, setDraft] = useState("")
  const [chatsOpen, setChatsOpen] = useState(false)
  const [composerKey, setComposerKey] = useState(0)
  const [mountedAt] = useState(() => Date.now())
  const [thread] = useState(createScrollAreaController)
  const askedRef = useRef<string | null>(null)
  const latestChat = useRef(chat)

  useEffect(() => {
    latestChat.current = chat
  })

  // A message the server refused goes back into the box instead of being lost.
  const send = useCallback(
    async (message: string, attachments?: readonly ChatAttachment[]) => {
      thread.scrollToEnd()
      const accepted = await latestChat.current.send(message, attachments)
      if (!accepted) {
        setDraft((current) => (current === "" ? message : current))
      }
    },
    [thread]
  )

  useEffect(() => {
    if (ask === undefined || ask.trim() === "") {
      askedRef.current = null
      return
    }
    if (askedRef.current === ask) return
    askedRef.current = ask
    requireAiConsent(() => send(ask)).catch(() => {
      setDraft(ask)
    })
    onAskConsumed?.()
  }, [ask, onAskConsumed, requireAiConsent, send])

  const suggest = useCallback(
    (prompt: string) => {
      runWithAiConsent(() => send(prompt))
    },
    [runWithAiConsent, send]
  )

  const respond = useCallback(
    (toolCallIds: readonly string[], approved: boolean) => {
      runWithAiConsent(() => latestChat.current.respond(toolCallIds, approved))
    },
    [runWithAiConsent]
  )

  const retry = useCallback(() => {
    runWithAiConsent(() => latestChat.current.retry())
  }, [runWithAiConsent])

  const startNewChat = () => {
    chat.reset()
    setDraft("")
    // A fresh composer takes the focus again.
    setComposerKey((previous) => previous + 1)
    onConversationChange(null)
  }

  const wide = width === "full"

  const transcript = useMemo(
    () =>
      chat.turns.map((turn, index) => (
        <TurnView
          key={turn.id}
          turn={turn}
          userId={userId}
          streaming={chat.isStreaming && index === chat.turns.length - 1}
          busy={chat.isStreaming}
          onRespond={respond}
          onRetry={retry}
        />
      )),
    [chat.isStreaming, chat.turns, respond, retry, userId]
  )

  const conversationList = (
    <ConversationList
      conversations={conversations.data}
      failed={conversations.isError}
      activeId={conversationId}
      now={mountedAt}
      onOpen={() => {
        setChatsOpen(false)
      }}
      onDelete={(id) => {
        deleteConversation.mutate(id)
        if (id === conversationId) startNewChat()
      }}
      onRetry={() => {
        void conversations.refetch()
      }}
    />
  )

  return (
    <div data-slot="myra-screen">
      <PageContainer>
        <PageHeader
          title={MYRA_TITLE}
          actions={
            <>
              {wide ? null : (
                <Button
                  onClick={() => {
                    setChatsOpen(true)
                  }}
                >
                  {CHATS}
                </Button>
              )}
              <Button onClick={startNewChat}>
                <SquarePenIcon data-icon="inline-start" aria-hidden="true" />
                {NEW_CHAT}
              </Button>
            </>
          }
        />
        <div data-slot="myra-body">
          <div data-slot="myra-thread-column">
            {chat.isLoadingHistory ? (
              <div data-slot="myra-loading" role="status">
                <Spinner />
                <span data-slot="visually-hidden">{LOADING_CHAT}</span>
              </div>
            ) : chat.historyFailed ? (
              <div data-slot="myra-column">
                <ErrorState
                  headline={CHAT_FAILED}
                  headingLevel="none"
                  actions={[{ label: TRY_AGAIN, onClick: chat.refetchHistory }]}
                />
              </div>
            ) : chat.turns.length === 0 ? (
              <ChatEmptyState onSuggestion={suggest} />
            ) : (
              <div data-slot="myra-thread">
                <ScrollArea type="hover" stickToEnd controller={thread}>
                  <ScrollAreaViewport
                    role="log"
                    aria-live="polite"
                    aria-label={TRANSCRIPT_LABEL}
                  >
                    <ScrollAreaContent>
                      <div data-slot="myra-turns">{transcript}</div>
                    </ScrollAreaContent>
                  </ScrollAreaViewport>
                  <ScrollAreaScrollbar>
                    <ScrollAreaThumb />
                  </ScrollAreaScrollbar>
                  <div data-slot="myra-jump">
                    <ScrollAreaScrollToEnd
                      render={(props, state) => (
                        <Button
                          {...props}
                          data-size="icon-sm"
                          aria-label={JUMP_TO_LATEST}
                          hidden={!state.visible}
                        />
                      )}
                    >
                      <ArrowDownIcon aria-hidden="true" />
                    </ScrollAreaScrollToEnd>
                  </div>
                </ScrollArea>
              </div>
            )}
            <div data-slot="myra-footer">
              {chat.rateLimit === null ? null : (
                <div data-testid="rate-limit">
                  <RateLimitBanner error={chat.rateLimit} />
                </div>
              )}
              <Composer
                key={composerKey}
                userId={userId}
                streaming={chat.isStreaming}
                autoFocus={width !== "phone"}
                draft={draft}
                onDraftChange={setDraft}
                runWithAiConsent={runWithAiConsent}
                onSend={send}
                onStop={chat.stop}
                note={<QuotaNote usage={usage.data} />}
              />
            </div>
          </div>
          {wide ? (
            <aside data-slot="myra-chats">{conversationList}</aside>
          ) : null}
        </div>
      </PageContainer>
      {wide ? null : (
        <AdaptiveSheet
          open={chatsOpen}
          onOpenChange={setChatsOpen}
          title={CHATS}
        >
          {conversationList}
        </AdaptiveSheet>
      )}
      {aiFeaturesDialog}
    </div>
  )
}
