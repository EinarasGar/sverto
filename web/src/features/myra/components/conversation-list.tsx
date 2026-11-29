import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { Trash2Icon } from "lucide-react"

import { ConfirmDialog } from "@/components/primitives"
import { ErrorState } from "@/components/states"

import { groupConversations, type ConversationSummary } from "../api"
import {
  CHATS,
  CHATS_FAILED,
  DELETE_CHAT,
  DELETE_CHAT_BODY,
  DELETE_CHAT_NAMED,
  DELETE_CHAT_TITLE,
  LOADING_CHATS,
  NO_CHATS,
  TRY_AGAIN,
  UNTITLED_CHAT,
} from "../copy"

const SKELETON_ROWS = 4

export function ConversationList({
  conversations,
  failed,
  activeId,
  now,
  onOpen,
  onDelete,
  onRetry,
}: {
  conversations: readonly ConversationSummary[] | undefined
  failed: boolean
  activeId: string | null
  now: number
  onOpen: () => void
  onDelete: (conversationId: string) => void
  onRetry: () => void
}) {
  // The chat stays named while the dialog closes.
  const [deleteTarget, setDeleteTarget] = useState<ConversationSummary | null>(
    null
  )
  const [confirming, setConfirming] = useState(false)

  if (conversations === undefined) {
    return failed ? (
      <ErrorState
        headline={CHATS_FAILED}
        headingLevel="none"
        actions={[{ label: TRY_AGAIN, onClick: onRetry }]}
      />
    ) : (
      <div
        data-slot="myra-chat-skeleton"
        role="status"
        aria-label={LOADING_CHATS}
      >
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <div key={index} data-slot="skeleton" />
        ))}
      </div>
    )
  }
  if (conversations.length === 0) {
    return <p data-slot="myra-chat-none">{NO_CHATS}</p>
  }

  return (
    <nav data-slot="myra-chat-list" aria-label={CHATS}>
      {groupConversations(conversations, now).map((group) => (
        <section key={group.label} data-slot="myra-chat-group">
          <h2>{group.label}</h2>
          <ul>
            {group.items.map((conversation) => {
              const title = conversation.title ?? UNTITLED_CHAT
              return (
                <li key={conversation.id} data-slot="myra-chat-item">
                  <Link
                    to="/ai-chat"
                    search={{ chat: conversation.id }}
                    data-slot="myra-chat-link"
                    aria-current={
                      conversation.id === activeId ? "page" : undefined
                    }
                    onClick={onOpen}
                  >
                    <span>{title}</span>
                  </Link>
                  <button
                    type="button"
                    data-slot="myra-chat-action"
                    aria-label={DELETE_CHAT_NAMED(title)}
                    onClick={() => {
                      setDeleteTarget(conversation)
                      setConfirming(true)
                    }}
                  >
                    <Trash2Icon aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_CHAT_TITLE(deleteTarget?.title ?? UNTITLED_CHAT)}
        description={DELETE_CHAT_BODY}
        confirmLabel={DELETE_CHAT}
        onConfirm={() => {
          if (deleteTarget !== null) onDelete(deleteTarget.id)
        }}
      />
    </nav>
  )
}
