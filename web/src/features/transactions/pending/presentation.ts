import { formatDateStamp } from "@/lib/format"

import type { ReadyReceipt } from "./api"

export function receiptTitle(receipt: ReadyReceipt): string {
  return receipt.description ?? "Receipt"
}

export function receiptDate(receipt: ReadyReceipt): string {
  return receipt.receiptDate === null
    ? ""
    : formatDateStamp(receipt.receiptDate, { year: "always" })
}
