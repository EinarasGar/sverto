import { useState } from "react"

import { act, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { AuthMe } from "@/api"
import { authMeQueryKey } from "@/auth"
import { TEST_USER_ID } from "@/auth/test-harness"
import { stubViewport } from "@/test/viewport"

const createConversation = vi.fn()
const listConversations = vi.fn()
const getMessages = vi.fn()
const deleteConversation = vi.fn()
const getUsage = vi.fn()
const getAccounts = vi.fn()
const postAiFeatures = vi.fn()

vi.mock("@/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api")>()),
  AIConversationsApiFactory: () => ({
    createConversation: (userId: string) =>
      createConversation(userId) as unknown,
    listConversations: (userId: string, options: unknown) =>
      listConversations(userId, options) as unknown,
    getMessages: (userId: string, id: string, options: unknown) =>
      getMessages(userId, id, options) as unknown,
    deleteConversation: (userId: string, id: string) =>
      deleteConversation(userId, id) as unknown,
  }),
  AIApiFactory: () => ({
    getUsage: (userId: string, options: unknown) =>
      getUsage(userId, options) as unknown,
  }),
  AccountsApiFactory: () => ({
    getAccounts: (userId: string, options: unknown) =>
      getAccounts(userId, options) as unknown,
  }),
  UsersApiFactory: () => ({
    postAiFeatures: (userId: string, body: unknown) =>
      postAiFeatures(userId, body) as unknown,
  }),
}))

const { createTestQueryClient, renderMyra, RoutedMyra, sseFrame, sseResponse } =
  await import("./test-harness")

const AGGREGATE_OUTPUT = JSON.stringify({
  currency: "GBP",
  groups: [
    { group_name: "Groceries", total_amount: -412.5, transaction_count: 18 },
    { group_name: "Transport", total_amount: -87.25, transaction_count: 6 },
  ],
})

const ANSWER_FRAMES = [
  sseFrame("tool_call", {
    call_id: "call-1",
    name: "aggregate_transactions",
    input: { group_by: "category", description_filter: "tesco" },
  }),
  sseFrame("tool_result", {
    name: "aggregate_transactions",
    output: AGGREGATE_OUTPUT,
  }),
  sseFrame("text", "You spent most on groceries."),
  sseFrame("done", ""),
]

const PROPOSAL_FRAMES = [
  sseFrame("tool_request", {
    tool_call_id: "call-w1",
    name: "create_transaction",
    args: {
      date: "2026-06-04",
      description: "Tesco",
      amount: 42.18,
      account_id: "acc-1",
      category_id: 7,
      asset_id: 1,
    },
  }),
  sseFrame("done", ""),
]

let sseCalls: { url: string; init: RequestInit | undefined }[] = []
let sseQueue: Response[] = []

function fetchStub(input: RequestInfo | URL, init?: RequestInit) {
  sseCalls.push({ url: String(input), init })
  const next = sseQueue.shift()
  if (next === undefined)
    return Promise.resolve(sseResponse([sseFrame("done", "")]))
  return Promise.resolve(next)
}

beforeEach(() => {
  sseCalls = []
  sseQueue = []
  stubViewport(1440)
  createConversation.mockResolvedValue({ data: { id: "conv-1" } })
  listConversations.mockResolvedValue({
    data: [
      {
        id: "conv-0",
        title: "Groceries last month",
        created_at: "2026-07-31T08:00:00.000Z",
        updated_at: "2026-07-31T08:00:00.000Z",
      },
    ],
  })
  getMessages.mockResolvedValue({ data: [] })
  deleteConversation.mockResolvedValue({ data: undefined })
  postAiFeatures.mockResolvedValue({ data: {} })
  getUsage.mockResolvedValue({
    data: {
      hourly: {
        input: { used: 85, limit: 100 },
        output: { used: 0, limit: 0 },
        reset_at: "2026-07-31T10:00:00.000Z",
      },
      monthly: {
        input: { used: 5, limit: 100 },
        output: { used: 0, limit: 0 },
        reset_at: "2026-08-01T00:00:00.000Z",
      },
    },
  })
  getAccounts.mockResolvedValue({
    data: {
      accounts: [
        {
          account_id: "acc-1",
          name: "Lloyds Current",
          account_type: 1,
          liquidity_type: 1,
          ownership_share: 1,
        },
      ],
      lookup_tables: {
        assets: [],
        account_types: [{ id: 1, name: "Current" }],
        account_liquidity_types: [{ id: 1, name: "Liquid" }],
      },
    },
  })
  vi.stubGlobal("fetch", vi.fn(fetchStub))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

async function ask(question: string) {
  const user = userEvent.setup()
  const input = await screen.findByRole("textbox", { name: "Message" })
  await user.type(input, question)
  await user.click(screen.getByRole("button", { name: "Send" }))
  return user
}

describe("Myra, end to end over a real SSE stream", () => {
  it("sends a question and streams the answer under it", async () => {
    sseQueue = [sseResponse(ANSWER_FRAMES)]
    await renderMyra(<RoutedMyra />)
    await ask("what did I spend on groceries?")

    await waitFor(() => {
      expect(createConversation).toHaveBeenCalledWith(TEST_USER_ID)
    })
    await waitFor(() => {
      expect(sseCalls[0]?.url).toContain(
        `/api/users/${TEST_USER_ID}/ai/conversations/conv-1/messages`
      )
    })
    expect(JSON.parse(String(sseCalls[0]?.init?.body))).toEqual({
      message: "what did I spend on groceries?",
      file_ids: [],
    })

    expect(
      await screen.findByText("You spent most on groceries.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("what did I spend on groceries?")
    ).toBeInTheDocument()
  })

  it("replaces a finished answer with the stored one, which the stream can fall short of", async () => {
    sseQueue = [
      sseResponse([
        sseFrame("text", "You spent on groceries."),
        sseFrame("done", ""),
      ]),
    ]
    getMessages.mockResolvedValue({
      data: [
        {
          id: "m1",
          role: "user",
          content: { type: "user", content: "groceries?" },
          file_ids: [],
          created_at: "2026-07-31T08:00:00.000Z",
        },
        {
          id: "m2",
          role: "assistant",
          content: {
            type: "assistant",
            content: "You spent £412.50 on groceries.",
          },
          file_ids: [],
          created_at: "2026-07-31T08:00:01.000Z",
        },
      ],
    })
    await renderMyra(<RoutedMyra />)
    await ask("groceries?")

    expect(
      await screen.findByText("You spent £412.50 on groceries.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("You spent on groceries.")
    ).not.toBeInTheDocument()
  })

  it("stops an answer mid-stream, keeps what arrived and offers Send again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(sseFrame("text", "So far"))
            )
            init?.signal?.addEventListener("abort", () => {
              controller.error(new DOMException("Aborted", "AbortError"))
            })
          },
        })
        return Promise.resolve(
          new Response(body, {
            status: 200,
            headers: { "content-type": "text/event-stream" },
          })
        )
      })
    )
    await renderMyra(<RoutedMyra />)
    const user = await ask("a long question")

    expect(await screen.findByText("So far")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Stop" }))

    expect(await screen.findByRole("button", { name: "Send" })).toBeDisabled()
    expect(screen.getByText("So far")).toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("collapses the tool call to one line and shows parameters and result on demand", async () => {
    sseQueue = [sseResponse(ANSWER_FRAMES)]
    await renderMyra(<RoutedMyra />)
    const user = await ask("groceries?")

    const line = await screen.findByRole("button", {
      name: "Ran aggregate transactions",
    })
    expect(screen.queryByText(/group_by/)).not.toBeInTheDocument()

    await user.click(line)
    expect(
      await screen.findByText(/"group_by": "category"/)
    ).toBeInTheDocument()
    expect(screen.getByText(/"group_name": "Groceries"/)).toBeInTheDocument()
  })

  it("asks for approval and writes nothing until approved", async () => {
    sseQueue = [
      sseResponse(PROPOSAL_FRAMES),
      sseResponse([sseFrame("done", "")]),
    ]
    await renderMyra(<RoutedMyra />)
    const user = await ask("log a £42.18 tesco shop")

    const approval = await screen.findByTestId("proposal")
    expect(
      within(approval).getByRole("heading", {
        level: 4,
        name: "Record a transaction",
      })
    ).toBeInTheDocument()
    expect(within(approval).getByText("Tesco")).toBeInTheDocument()
    expect(
      await within(approval).findByText("Lloyds Current")
    ).toBeInTheDocument()
    expect(sseCalls).toHaveLength(1)

    await user.click(within(approval).getByRole("button", { name: "Approve" }))
    await waitFor(() => {
      expect(sseCalls).toHaveLength(2)
    })
    expect(JSON.parse(String(sseCalls[1]?.init?.body))).toEqual({
      tool_approvals: [{ tool_call_id: "call-w1", approved: true }],
    })
    expect(await within(approval).findByText("Approved")).toBeInTheDocument()
    expect(within(approval).getByText("Tesco")).toBeInTheDocument()
    expect(
      within(approval).queryByRole("button", { name: "Approve" })
    ).not.toBeInTheDocument()
  })

  it("marks a denied proposal and sends the refusal", async () => {
    sseQueue = [
      sseResponse(PROPOSAL_FRAMES),
      sseResponse([sseFrame("done", "")]),
    ]
    await renderMyra(<RoutedMyra />)
    const user = await ask("log a tesco shop")

    const approval = await screen.findByTestId("proposal")
    await user.click(within(approval).getByRole("button", { name: "Deny" }))

    expect(await within(approval).findByText("Denied")).toBeInTheDocument()
    expect(JSON.parse(String(sseCalls[1]?.init?.body))).toEqual({
      tool_approvals: [{ tool_call_id: "call-w1", approved: false }],
    })
  })

  it("shows every pending proposal at once with one Approve all", async () => {
    sseQueue = [
      sseResponse([
        sseFrame("tool_request", {
          tool_call_id: "call-w1",
          name: "create_transaction",
          args: { description: "Tesco", amount: 42.18 },
        }),
        sseFrame("tool_request", {
          tool_call_id: "call-w2",
          name: "delete_transaction",
          args: { transaction_id: "t9" },
        }),
        sseFrame("done", ""),
      ]),
      sseResponse([sseFrame("done", "")]),
    ]
    await renderMyra(<RoutedMyra />)
    const user = await ask("tidy up")

    expect(await screen.findAllByTestId("proposal")).toHaveLength(2)
    await user.click(screen.getByRole("button", { name: "Approve all 2" }))
    await waitFor(() => {
      expect(sseCalls).toHaveLength(2)
    })
    expect(JSON.parse(String(sseCalls[1]?.init?.body))).toEqual({
      tool_approvals: [
        { tool_call_id: "call-w1", approved: true },
        { tool_call_id: "call-w2", approved: true },
      ],
    })
  })

  it("surfaces a mid-stream error inline with a retry, never a dialog", async () => {
    sseQueue = [
      sseResponse([
        sseFrame("text", "Working on it"),
        sseFrame("error", {
          kind: "provider_unavailable",
          message: "The model stopped responding.",
        }),
      ]),
      sseResponse([sseFrame("text", " — done."), sseFrame("done", "")]),
    ]
    await renderMyra(<RoutedMyra />)
    const user = await ask("groceries?")

    const alert = await screen.findByRole("alert")
    expect(
      within(alert).getByText("This answer did not finish.")
    ).toBeInTheDocument()
    expect(
      within(alert).getByText("The model stopped responding.")
    ).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    await user.click(within(alert).getByRole("button", { name: "Try again" }))
    await waitFor(() => {
      expect(sseCalls[1]?.url).toContain("/conversations/conv-1/retry")
    })
    expect(sseCalls[1]?.init?.body).toBeUndefined()
  })

  it("shows a rate limit above the composer and hands the unsent message back", async () => {
    sseQueue = [
      new Response(
        JSON.stringify({
          error_type: "RateLimited",
          message: "Rate limit exceeded.",
          errors: [],
          details: {
            kind: "rate_limited",
            message: "You have used this hour's Myra allowance.",
            reset_at: "2026-07-31T11:00:00.000Z",
          },
        }),
        { status: 429, headers: { "content-type": "application/json" } }
      ),
    ]
    await renderMyra(<RoutedMyra />)
    await ask("groceries?")

    const banner = await screen.findByTestId("rate-limit")
    expect(
      within(banner).getByText(/used this hour's Myra allowance/)
    ).toBeInTheDocument()
    expect(within(banner).getByText(/Try again after/)).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.queryByRole("log")).not.toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue(
      "groceries?"
    )
  })

  it("asks the question the palette carried", async () => {
    sseQueue = [sseResponse(ANSWER_FRAMES)]
    const consumed = vi.fn()
    await renderMyra(
      <RoutedMyra ask="is my portfolio up?" onAskConsumed={consumed} />
    )

    await waitFor(() => {
      expect(sseCalls).toHaveLength(1)
    })
    expect(JSON.parse(String(sseCalls[0]?.init?.body))).toEqual({
      message: "is my portfolio up?",
      file_ids: [],
    })
    expect(consumed).toHaveBeenCalled()
  })

  it("sends the same palette question again after the first was consumed", async () => {
    sseQueue = [sseResponse(ANSWER_FRAMES), sseResponse(ANSWER_FRAMES)]
    let setAsk: (value: string | undefined) => void = () => {}
    function Driver() {
      const [askValue, set] = useState<string | undefined>("groceries?")
      setAsk = set
      return (
        <RoutedMyra
          ask={askValue}
          onAskConsumed={() => {
            set(undefined)
          }}
        />
      )
    }

    await renderMyra(<Driver />)
    await waitFor(() => {
      expect(sseCalls).toHaveLength(1)
    })

    act(() => {
      setAsk("groceries?")
    })
    await waitFor(() => {
      expect(sseCalls).toHaveLength(2)
    })
  })

  it("names only the usage windows that are close to their limit", async () => {
    await renderMyra(<RoutedMyra />)
    const usage = await screen.findByText(/Hourly limit/)
    expect(usage).toHaveTextContent(/^Hourly limit 85% used\.$/)
  })

  it("opens a stored chat from the list and restores its proposal state", async () => {
    getMessages.mockResolvedValue({
      data: [
        {
          id: "m1",
          role: "user",
          content: { type: "user", content: "log a shop" },
          file_ids: [],
          created_at: "2026-07-31T08:00:00.000Z",
        },
        {
          id: "m2",
          role: "assistant",
          content: {
            type: "assistant_tool_call",
            tool_call_id: "call-w1",
            name: "create_transaction",
            args: '{"description":"Tesco","amount":42.18,"account_id":"acc-1"}',
          },
          file_ids: [],
          created_at: "2026-07-31T08:00:01.000Z",
        },
      ],
    })
    await renderMyra(<RoutedMyra />)
    const user = userEvent.setup()
    const chat = await screen.findByRole("link", {
      name: "Groceries last month",
    })
    await user.click(chat)

    const approval = await screen.findByTestId("proposal")
    expect(within(approval).getByText("Tesco")).toBeInTheDocument()
    expect(
      within(approval).getByRole("button", { name: "Approve" })
    ).toBeInTheDocument()
    expect(screen.getByText("log a shop")).toBeInTheDocument()
    expect(chat).toHaveAttribute("aria-current", "page")
  })

  it("deletes a chat after asking, and leaves it if it was open", async () => {
    deleteConversation.mockImplementation(() => {
      listConversations.mockResolvedValue({ data: [] })
      return Promise.resolve({ data: undefined })
    })
    await renderMyra(<RoutedMyra />)
    const user = userEvent.setup()
    await user.click(
      await screen.findByRole("link", { name: "Groceries last month" })
    )
    await user.click(
      screen.getByRole("button", { name: "Delete Groceries last month" })
    )
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete chat",
      })
    )

    await waitFor(() => {
      expect(deleteConversation).toHaveBeenCalledWith(TEST_USER_ID, "conv-0")
    })
    await waitFor(() => {
      expect(
        screen.queryByRole("link", { name: "Groceries last month" })
      ).not.toBeInTheDocument()
    })
    expect(
      screen.getByRole("heading", { name: "Ask Myra about your money" })
    ).toBeInTheDocument()
  })

  it("offers Try again on a stored chat that stopped mid-answer", async () => {
    getMessages.mockResolvedValue({
      data: [
        {
          id: "m1",
          role: "user",
          content: { type: "user", content: "how much on food?" },
          file_ids: [],
          created_at: "2026-07-31T08:00:00.000Z",
        },
      ],
    })
    await renderMyra(<RoutedMyra />)
    const user = userEvent.setup()
    await user.click(
      await screen.findByRole("link", { name: "Groceries last month" })
    )

    const alert = await screen.findByRole("alert")
    expect(
      within(alert).getByText("This answer did not finish.")
    ).toBeInTheDocument()
    await user.click(within(alert).getByRole("button", { name: "Try again" }))
    await waitFor(() => {
      expect(sseCalls[0]?.url).toContain("/conversations/conv-0/retry")
    })
  })
})

function aiFeaturesDisabledResponse(): Response {
  return new Response(
    JSON.stringify({
      error_type: "AiFeaturesDisabled",
      message: "AI features are disabled for this account.",
      errors: [],
    }),
    { status: 403, headers: { "content-type": "application/json" } }
  )
}

function messageBox(): HTMLElement {
  return screen.getByRole("textbox", { name: "Message" })
}

describe("Myra while AI features are off", () => {
  it("asks before sending, and keeps the draft when the answer is Not now", async () => {
    await renderMyra(
      <RoutedMyra />,
      createTestQueryClient({ aiFeaturesEnabled: false })
    )
    const user = await ask("groceries?")

    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText("Turn on AI features?")).toBeVisible()
    await user.click(within(dialog).getByRole("button", { name: "Not now" }))

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    })
    expect(sseCalls).toHaveLength(0)
    expect(createConversation).not.toHaveBeenCalled()
    expect(postAiFeatures).not.toHaveBeenCalled()
    expect(messageBox()).toHaveValue("groceries?")
  })

  it("puts a palette question in the composer when the answer is Not now", async () => {
    const user = userEvent.setup()
    await renderMyra(
      <RoutedMyra ask="is my portfolio up?" />,
      createTestQueryClient({ aiFeaturesEnabled: false })
    )

    const dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: "Not now" }))

    await waitFor(() => {
      expect(messageBox()).toHaveValue("is my portfolio up?")
    })
    expect(sseCalls).toHaveLength(0)
  })

  it("sends the message once AI features are turned on", async () => {
    sseQueue = [sseResponse(ANSWER_FRAMES)]
    await renderMyra(
      <RoutedMyra />,
      createTestQueryClient({ aiFeaturesEnabled: false })
    )
    const user = await ask("groceries?")

    await user.click(await screen.findByRole("button", { name: "Turn on" }))

    await waitFor(() => {
      expect(sseCalls).toHaveLength(1)
    })
    expect(postAiFeatures).toHaveBeenCalledWith(TEST_USER_ID, {
      enabled: true,
    })
    expect(JSON.parse(String(sseCalls[0]?.init?.body))).toEqual({
      message: "groceries?",
      file_ids: [],
    })
    expect(
      await screen.findByText("You spent most on groceries.")
    ).toBeInTheDocument()
    expect(messageBox()).toHaveValue("")
  })

  it("asks again when the server refuses a stale flag, then resends the same message", async () => {
    sseQueue = [aiFeaturesDisabledResponse(), sseResponse(ANSWER_FRAMES)]
    const queryClient = createTestQueryClient()
    await renderMyra(<RoutedMyra />, queryClient)
    const user = await ask("groceries?")

    const dialog = await screen.findByRole("alertdialog")
    expect(
      queryClient.getQueryData<AuthMe>(authMeQueryKey)?.ai_features_enabled
    ).toBe(false)
    expect(screen.queryByText("groceries?")).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole("button", { name: "Turn on" }))

    await waitFor(() => {
      expect(sseCalls).toHaveLength(2)
    })
    expect(createConversation).toHaveBeenCalledTimes(1)
    expect(sseCalls[1]?.url).toContain("/conversations/conv-1/messages")
    expect(JSON.parse(String(sseCalls[1]?.init?.body))).toEqual({
      message: "groceries?",
      file_ids: [],
    })
    expect(
      await screen.findByText("You spent most on groceries.")
    ).toBeInTheDocument()
  })

  it("asks before an approval is sent to Myra", async () => {
    sseQueue = [
      sseResponse(PROPOSAL_FRAMES),
      sseResponse([sseFrame("done", "")]),
    ]
    const queryClient = createTestQueryClient()
    await renderMyra(<RoutedMyra />, queryClient)
    const user = await ask("log a tesco shop")
    const approval = await screen.findByTestId("proposal")

    act(() => {
      queryClient.setQueryData<AuthMe>(authMeQueryKey, (me) =>
        me === undefined ? me : { ...me, ai_features_enabled: false }
      )
    })
    await user.click(within(approval).getByRole("button", { name: "Approve" }))

    expect(await screen.findByRole("alertdialog")).toBeInTheDocument()
    expect(sseCalls).toHaveLength(1)

    await user.click(screen.getByRole("button", { name: "Turn on" }))
    await waitFor(() => {
      expect(sseCalls).toHaveLength(2)
    })
    expect(JSON.parse(String(sseCalls[1]?.init?.body))).toEqual({
      tool_approvals: [{ tool_call_id: "call-w1", approved: true }],
    })
  })

  it("puts a refused approval back to pending so it can be approved again", async () => {
    sseQueue = [sseResponse(PROPOSAL_FRAMES), aiFeaturesDisabledResponse()]
    await renderMyra(<RoutedMyra />)
    const user = await ask("log a tesco shop")
    const approval = await screen.findByTestId("proposal")

    await user.click(within(approval).getByRole("button", { name: "Approve" }))
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Not now",
      })
    )

    expect(
      await within(approval).findByRole("button", { name: "Approve" })
    ).toBeEnabled()
    expect(sseCalls).toHaveLength(2)
  })
})
