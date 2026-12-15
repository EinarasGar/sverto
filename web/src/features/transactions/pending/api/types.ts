import type { MergeQuickUploadRequest } from "@/api"
import type { AccountRef } from "@/lib/domain/refs"
import type {
  AccountId,
  AssetId,
  CategoryId,
  HeldTransactionId,
  QuickUploadId,
} from "@/lib/query"

import type { LedgerTransactionRow, NativeAmount } from "../../api"

export type ReceiptMergeDraft = Omit<MergeQuickUploadRequest, "transaction_id">

export interface ReceiptLine {
  readonly description: string | null
  readonly categoryId: CategoryId | null
  readonly amount: number | null
}

export interface ReadyReceipt {
  readonly quickUploadId: QuickUploadId
  readonly description: string | null
  readonly receiptDate: Date | null
  readonly uploadedAt: Date
  readonly lines: readonly ReceiptLine[]
  readonly total: number | null
  readonly assetId: AssetId | null
  readonly accountId: AccountId | null
  readonly mergeDraft: ReceiptMergeDraft | null
}

export interface HeldTransaction {
  readonly id: HeldTransactionId
  readonly providerName: string
  readonly account: AccountRef
  readonly date: Date
  readonly description: string
  readonly amount: NativeAmount
  readonly candidates: readonly HeldCandidate[]
  readonly awaitingApproval: boolean
}

export interface HeldCandidate {
  readonly row: LedgerTransactionRow
  readonly amount: NativeAmount | null
}
