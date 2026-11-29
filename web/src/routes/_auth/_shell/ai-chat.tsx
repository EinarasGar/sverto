import { useCallback } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { z } from "zod"

import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { MyraScreen } from "@/features/myra"

const myraSearchSchema = z.object({
  chat: z.string().optional(),
  ask: z.string().optional(),
  // Still sent by the command palette; the chat no longer uses it.
  context: z.string().optional(),
})

function MyraRoute() {
  const { chat, ask } = Route.useSearch()
  const navigate = useNavigate()

  const openChat = useCallback(
    (conversationId: string | null, options?: { replace: boolean }) => {
      void navigate({
        to: "/ai-chat",
        search: conversationId === null ? {} : { chat: conversationId },
        replace: options?.replace ?? false,
      })
    },
    [navigate]
  )

  const clearAsk = useCallback(() => {
    void navigate({
      to: "/ai-chat",
      search: (previous) => ({
        ...(previous.chat === undefined ? {} : { chat: previous.chat }),
      }),
      replace: true,
    })
  }, [navigate])

  return (
    <MyraScreen
      conversationId={chat ?? null}
      onConversationChange={openChat}
      ask={ask}
      onAskConsumed={clearAsk}
    />
  )
}

export const Route = createFileRoute("/_auth/_shell/ai-chat")({
  validateSearch: myraSearchSchema,
  component: MyraRoute,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
