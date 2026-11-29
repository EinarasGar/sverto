import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { stubViewport } from "@/test/viewport"

const createConversation = vi.fn()
const listConversations = vi.fn()
const getMessages = vi.fn()
const getUsage = vi.fn()
const getAccounts = vi.fn()

vi.mock("@/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api")>()),
  AIConversationsApiFactory: () => ({
    createConversation: (userId: string) =>
      createConversation(userId) as unknown,
    listConversations: (userId: string, options: unknown) =>
      listConversations(userId, options) as unknown,
    getMessages: (userId: string, id: string, options: unknown) =>
      getMessages(userId, id, options) as unknown,
  }),
  AIApiFactory: () => ({
    getUsage: (userId: string, options: unknown) =>
      getUsage(userId, options) as unknown,
  }),
  AccountsApiFactory: () => ({
    getAccounts: (userId: string, options: unknown) =>
      getAccounts(userId, options) as unknown,
  }),
}))

const { renderMyra, RoutedMyra, sseFrame, sseResponse } =
  await import("./test-harness")

const ANSWER = `Your net worth is **£156,452.75** today.

### Portfolio

| Asset | Market value |
|:---|:---|
| Apple Inc | £12,480.20 |
| Cash | £1,204.00 |

See the [ledger](/transactions) for the detail.`

function textFrame(text: string): string {
  const data = text
    .split("\n")
    .map((line) => `data: ${line}`)
    .join("\n")
  return `event: text\n${data}\n\n`
}

const SPLIT_AT = ANSWER.indexOf("| Apple")

const STREAMED = [
  textFrame(ANSWER.slice(0, SPLIT_AT)),
  textFrame(ANSWER.slice(SPLIT_AT)),
  sseFrame("done", ""),
]

let sseQueue: Response[] = []

function fetchStub() {
  const next = sseQueue.shift()
  if (next === undefined)
    return Promise.resolve(sseResponse([sseFrame("done", "")]))
  return Promise.resolve(next)
}

beforeEach(() => {
  sseQueue = []
  stubViewport(1440)
  createConversation.mockResolvedValue({ data: { id: "conv-1" } })
  listConversations.mockResolvedValue({ data: [] })
  getMessages.mockResolvedValue({ data: [] })
  getUsage.mockRejectedValue(new Error("no usage"))
  getAccounts.mockResolvedValue({
    data: {
      accounts: [],
      lookup_tables: {
        assets: [],
        account_types: [],
        account_liquidity_types: [],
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

describe("Myra's answers as rendered markdown", () => {
  it("draws the table, the bold figure and the link instead of their source", async () => {
    sseQueue = [sseResponse(STREAMED)]
    await renderMyra(<RoutedMyra />)
    await ask("how am I doing?")

    const table = await screen.findByRole("table")
    expect(
      within(table).getByRole("columnheader", { name: "Market value" })
    ).toHaveAttribute("data-numeric")
    expect(within(table).getByRole("cell", { name: "Apple Inc" })).toBeVisible()

    expect(screen.queryByText(/\|:---\|/)).not.toBeInTheDocument()
    expect(screen.queryByText(/\*\*£156,452\.75\*\*/)).not.toBeInTheDocument()
    expect(screen.getByText("£156,452.75").tagName).toBe("STRONG")

    expect(screen.getByRole("heading", { level: 6 })).toHaveTextContent(
      "Portfolio"
    )
    expect(screen.getByRole("link", { name: "ledger" })).toHaveAttribute(
      "href",
      "/transactions"
    )
  })

  it("keeps Myra's thinking folded away under one control", async () => {
    sseQueue = [
      sseResponse([
        sseFrame("reasoning", "Summing the groceries category first."),
        textFrame("About £412."),
        sseFrame("done", ""),
      ]),
    ]
    await renderMyra(<RoutedMyra />)
    const user = await ask("how much on groceries?")

    const thinking = await screen.findByRole("button", {
      name: "Thought process",
    })
    expect(screen.queryByText(/Summing the groceries/)).not.toBeInTheDocument()
    await user.click(thinking)
    expect(
      await screen.findByText("Summing the groceries category first.")
    ).toBeInTheDocument()
  })

  it("copies the answer back out as markdown", async () => {
    sseQueue = [sseResponse(STREAMED)]
    await renderMyra(<RoutedMyra />)
    const user = await ask("how am I doing?")

    await screen.findByRole("table")
    await user.click(screen.getByRole("button", { name: "Copy answer" }))

    await waitFor(async () => {
      expect(await navigator.clipboard.readText()).toBe(ANSWER)
    })
  })
})
