import type { IdentifiableQuickUploadResponse } from "@/api"

import { isReceiptReady } from "./quick-uploads"
import type { AssetId } from "@/lib/query"

import type { ReadyReceipt, ReceiptLine, ReceiptMergeDraft } from "./types"

function textOf(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null
}

function dateOf(value: unknown): Date | null {
  const stamp = textOf(value)
  if (stamp === null) return null
  const date = new Date(stamp)
  return Number.isNaN(date.getTime()) ? null : date
}

function recordOf(data: unknown): Record<string, unknown> | null {
  return typeof data === "object" && data !== null
    ? (data as Record<string, unknown>)
    : null
}

function amountOf(value: unknown): number | null {
  const text = textOf(value)
  if (text === null) return null
  const amount = Number(text)
  return Number.isFinite(amount) ? amount : null
}

function integerOf(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null
}

function itemsOf(record: Record<string, unknown>): Record<string, unknown>[] {
  const group = record["transactions"]
  const items: unknown[] =
    Array.isArray(group) && group.length > 0 ? group : [record]
  return items.map((item) => recordOf(item) ?? {})
}

function readLines(record: Record<string, unknown>): ReceiptLine[] {
  const fallback = integerOf(record["category_id"])
  return itemsOf(record).map((line) => ({
    description: textOf(line["description"]),
    categoryId: integerOf(line["category_id"]) ?? fallback,
    amount: amountOf(line["amount"]),
  }))
}

// A receipt is in one currency; lines that disagree leave it unknown.
function readAssetId(record: Record<string, unknown>): AssetId | null {
  const ids = new Set(
    itemsOf(record).map((line) => integerOf(line["asset_id"]))
  )
  if (ids.size === 1) {
    const [only] = ids
    if (only !== undefined && only !== null) return only
  }
  return integerOf(record["asset_id"])
}

function readMergeDraft(
  record: Record<string, unknown>,
  lines: readonly ReceiptLine[]
): ReceiptMergeDraft | null {
  const date = dateOf(record["date"])
  const categoryId = integerOf(record["category_id"])
  if (date === null || categoryId === null) return null

  const draftLines: ReceiptMergeDraft["lines"] = []
  for (const line of lines) {
    if (line.amount === null) return null
    draftLines.push({
      description: line.description,
      category_id: line.categoryId ?? categoryId,
      amount: line.amount,
    })
  }

  const description = textOf(record["description"])
  // The server rejects a merge into several lines without a group description.
  if (draftLines.length > 1 && description === null) return null

  return {
    description,
    category_id: categoryId,
    date: Math.floor(date.getTime() / 1000),
    lines: draftLines,
  }
}

function readyReceipt(upload: IdentifiableQuickUploadResponse): ReadyReceipt {
  const record = recordOf(upload.proposal_data)
  const lines = record === null ? [] : readLines(record)
  const amounts = lines.map((line) => line.amount)
  return {
    quickUploadId: upload.id,
    description: record === null ? null : textOf(record["description"]),
    receiptDate: record === null ? null : dateOf(record["date"]),
    uploadedAt: new Date(upload.created_at),
    lines,
    total:
      amounts.length === 0 || amounts.includes(null)
        ? null
        : amounts.reduce<number>((sum, amount) => sum + (amount ?? 0), 0),
    assetId: record === null ? null : readAssetId(record),
    accountId: record === null ? null : textOf(record["account_id"]),
    mergeDraft: record === null ? null : readMergeDraft(record, lines),
  }
}

export function readyReceipts(
  uploads: readonly IdentifiableQuickUploadResponse[]
): ReadyReceipt[] {
  return uploads.filter(isReceiptReady).map(readyReceipt)
}
