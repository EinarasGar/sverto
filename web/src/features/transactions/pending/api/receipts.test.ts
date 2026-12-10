import { describe, expect, it } from "vitest"

import type { IdentifiableQuickUploadResponse } from "@/api"

import { readyReceipts } from "./receipts"

const SINGLE = {
  description: "Tesco Express",
  amount: "-18.64",
  date: "2026-07-25",
}

function upload(
  overrides: Partial<IdentifiableQuickUploadResponse> = {}
): IdentifiableQuickUploadResponse {
  return {
    id: "upload-1",
    created_at: "2026-07-26T06:12:00.000Z",
    updated_at: "2026-07-26T06:14:00.000Z",
    source_file_id: "file-1",
    status: "proposal_ready",
    proposal_type: "receipt",
    proposal_data: SINGLE,
    lookup_tables: { accounts: [], assets: [], categories: [] },
    ...overrides,
  }
}

describe("readyReceipts", () => {
  it("reads a receipt's description and date", () => {
    const [item] = readyReceipts([upload()])
    expect(item?.description).toBe("Tesco Express")
    expect(item?.receiptDate?.getTime()).toBe(Date.UTC(2026, 6, 25))
  })

  it("leaves the description empty when the reading is in a shape it cannot read", () => {
    const [item] = readyReceipts([
      upload({ proposal_data: { merchant: "Tesco", total: -18.64 } }),
    ])
    expect(item?.description).toBeNull()
    expect(item?.mergeDraft).toBeNull()
  })

  it("merges a single receipt as one line read from its top-level fields", () => {
    const [item] = readyReceipts([
      upload({ proposal_data: { ...SINGLE, category_id: 7 } }),
    ])
    expect(item?.mergeDraft).toEqual({
      description: "Tesco Express",
      category_id: 7,
      date: Date.UTC(2026, 6, 25) / 1000,
      lines: [{ description: "Tesco Express", category_id: 7, amount: -18.64 }],
    })
  })

  it("merges a group receipt line by line, a line without a category taking the receipt's", () => {
    const [item] = readyReceipts([
      upload({
        proposal_data: {
          description: "Sainsbury's",
          date: "2026-07-25",
          category_id: 25,
          transactions: [
            { description: "Milk", amount: "-1.65", category_id: 25 },
            { description: "Wine", amount: "-6.50", category_id: 30 },
            { description: "Bags", amount: "-2.40", category_id: null },
          ],
        },
      }),
    ])
    expect(item?.mergeDraft).toEqual({
      description: "Sainsbury's",
      category_id: 25,
      date: Date.UTC(2026, 6, 25) / 1000,
      lines: [
        { description: "Milk", category_id: 25, amount: -1.65 },
        { description: "Wine", category_id: 30, amount: -6.5 },
        { description: "Bags", category_id: 25, amount: -2.4 },
      ],
    })
  })

  it("cannot merge several lines without a description, which the server rejects", () => {
    const [item] = readyReceipts([
      upload({
        proposal_data: {
          date: "2026-07-25",
          category_id: 25,
          transactions: [
            { description: "Milk", amount: "-1.65" },
            { description: "Wine", amount: "-6.50" },
          ],
        },
      }),
    ])
    expect(item?.mergeDraft).toBeNull()
  })

  it("reads every line, the total and the receipt's one currency", () => {
    const [item] = readyReceipts([
      upload({
        proposal_data: {
          description: "Sainsbury's",
          category_id: 25,
          transactions: [
            { description: "Milk", amount: "-1.65", asset_id: 45 },
            {
              description: "Wine",
              amount: "-6.50",
              asset_id: 45,
              category_id: 30,
            },
          ],
        },
      }),
    ])
    expect(item?.lines).toEqual([
      { description: "Milk", categoryId: 25, amount: -1.65 },
      { description: "Wine", categoryId: 30, amount: -6.5 },
    ])
    expect(item?.total).toBeCloseTo(-8.15)
    expect(item?.assetId).toBe(45)
  })

  it("leaves the total unknown when a line has no amount", () => {
    const [item] = readyReceipts([
      upload({
        proposal_data: {
          transactions: [{ amount: "-1.65" }, { description: "Wine" }],
        },
      }),
    ])
    expect(item?.total).toBeNull()
  })

  it("only lists receipts whose proposal is ready", () => {
    const ready = readyReceipts([
      upload({ id: "a", status: "processing" }),
      upload({ id: "b", status: "proposal_ready" }),
      upload({ id: "c", status: "failed" }),
    ])
    expect(ready.map((item) => item.quickUploadId)).toEqual(["b"])
  })
})
