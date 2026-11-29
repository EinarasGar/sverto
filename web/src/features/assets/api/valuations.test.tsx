import type { ReactNode } from "react"
import type { QueryKey } from "@tanstack/react-query"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { queryKeys } from "@/lib/query"

const stubs = vi.hoisted(() => ({
  postCustomAssetRates: vi.fn(),
  deleteAssetPairRates: vi.fn(),
}))

vi.mock("@/lib/api", () => ({ api: () => stubs }))

const { useDeleteValuation, useEditValuation } = await import("./mutations")

const USER = "00000000-0000-0000-0000-000000000000"
const keys = queryKeys.user(USER)

// What a valuation changes beyond the asset's own price list.
const DERIVED: QueryKey[] = [
  keys.portfolio.history({ defaultAssetId: 45, range: "1m" }),
  keys.portfolio.overview({ defaultAssetId: 45 }),
  keys.accounts.portfolioHistory("house", { defaultAssetId: 45, range: "1m" }),
  keys.properties.list(),
]

function seededClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  for (const key of DERIVED) client.setQueryData(key, {})
  return client
}

function wrapper(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("valuation mutations", () => {
  it("deletes through the one-second window around the valuation's time and refreshes the totals built on it", async () => {
    const client = seededClient()
    stubs.deleteAssetPairRates.mockResolvedValue({ data: undefined })

    const { result } = renderHook(() => useDeleteValuation(USER), {
      wrapper: wrapper(client),
    })
    result.current.mutate({ assetId: 9, referenceId: 45, date: 1_790_000_000 })

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
    expect(stubs.deleteAssetPairRates).toHaveBeenCalledWith(
      USER,
      9,
      45,
      1_790_000_000,
      1_790_000_001
    )
    for (const key of DERIVED) {
      expect(client.getQueryState(key)?.isInvalidated).toBe(true)
    }
  })

  it("adds the moved valuation before deleting the old one, and keeps the old one if the add fails", async () => {
    const calls: string[] = []
    stubs.postCustomAssetRates.mockImplementation(() => {
      calls.push("add")
      return Promise.reject(new Error("conflict"))
    })
    stubs.deleteAssetPairRates.mockImplementation(() => {
      calls.push("delete")
      return Promise.resolve({ data: undefined })
    })

    const { result } = renderHook(() => useEditValuation(USER), {
      wrapper: wrapper(seededClient()),
    })
    result.current.mutate({
      assetId: 9,
      referenceId: 45,
      from: { date: 1_790_000_000, value: 310000 },
      to: { date: 1_780_000_000, value: 305000 },
    })

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })
    expect(calls).toEqual(["add"])
  })
})
