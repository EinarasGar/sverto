import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type { TransactionId } from "@/lib/query"

export type EditorMode =
  | { readonly kind: "create"; readonly type?: TransactionTypeTag }
  | { readonly kind: "edit"; readonly transactionId: TransactionId }
