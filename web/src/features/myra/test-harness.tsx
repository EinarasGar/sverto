/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useNavigate,
  useRouterState,
  type AnyRouter,
  type RegisteredRouter,
} from "@tanstack/react-router"
import { render, screen } from "@testing-library/react"

import { FigureBaseCurrencyProvider } from "@/components/figure"

import { AuthSessionContext } from "@/auth"
import { seedAuthMe, TEST_SESSION } from "@/auth/test-harness"

import { MyraScreen } from "./myra-screen"

const PATHS = ["/", "/transactions", "/ai-chat"] as const

// The screen as its route mounts it: the open chat lives in the address.
export function RoutedMyra({
  ask,
  onAskConsumed,
}: {
  ask?: string | undefined
  onAskConsumed?: () => void
}) {
  const chat = useRouterState({
    select: (state) =>
      (state.location.search as { chat?: string }).chat ?? null,
  })
  const navigate = useNavigate()
  return (
    <MyraScreen
      conversationId={chat}
      onConversationChange={(conversationId, options) => {
        void navigate({
          to: "/ai-chat",
          search: conversationId === null ? {} : { chat: conversationId },
          replace: options?.replace ?? false,
        })
      }}
      ask={ask}
      {...(onAskConsumed === undefined ? {} : { onAskConsumed })}
    />
  )
}

export function createTestQueryClient({
  aiFeaturesEnabled = true,
}: { aiFeaturesEnabled?: boolean } = {}): QueryClient {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  })
  return seedAuthMe(queryClient, { ai_features_enabled: aiFeaturesEnabled })
}

export function sseResponse(frames: readonly string[]): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder()
      for (const frame of frames) controller.enqueue(encoder.encode(frame))
      controller.close()
    },
  })
  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  })
}

export function sseFrame(event: string, data: unknown): string {
  const payload = typeof data === "string" ? data : JSON.stringify(data)
  return `event: ${event}\ndata: ${payload}\n\n`
}

export async function renderMyra(
  node: ReactNode,
  queryClient: QueryClient = createTestQueryClient()
) {
  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <AuthSessionContext.Provider value={TEST_SESSION}>
          <FigureBaseCurrencyProvider currency={"GBP"}>
            <div data-testid="harness">{node}</div>
          </FigureBaseCurrencyProvider>
        </AuthSessionContext.Provider>
      </QueryClientProvider>
    ),
  })
  const routeTree = rootRoute.addChildren(
    PATHS.map((path) =>
      createRoute({
        getParentRoute: () => rootRoute,
        path,
        component: () => null,
      })
    )
  )
  const router: AnyRouter = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/ai-chat"] }),
  })
  const result = render(
    <RouterProvider router={router as unknown as RegisteredRouter} />
  )
  await screen.findByTestId("harness")
  return result
}
