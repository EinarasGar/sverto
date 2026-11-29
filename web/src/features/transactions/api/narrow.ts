import type {
  CombinedTransactionItem,
  GroupTransactionItem,
  RequiredIdentifiableTransaction,
} from "@/api"
import { isTransactionTypeTag } from "@/lib/domain/transaction-types"

export function isGroupItem(
  item: CombinedTransactionItem
): item is GroupTransactionItem {
  return item.item_type === "group"
}

// `api.ts` is `@ts-nocheck`ed, so `IndividualTransactionItem` loses the transaction union it
// extends; this rebuilds it behind a runtime check on the type tag.
export function asTransaction(
  item: CombinedTransactionItem
): RequiredIdentifiableTransaction | null {
  if (isGroupItem(item)) return null
  const tag: unknown = (item as { type?: unknown }).type
  if (!isTransactionTypeTag(tag)) return null
  return item as unknown as RequiredIdentifiableTransaction
}
