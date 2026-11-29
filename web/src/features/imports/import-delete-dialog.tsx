import { ConfirmDialog } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import type { ImportSessionId, UserId } from "@/lib/query"

import { useDeleteImportSession } from "./api"

function bankLinkSentence(pendingBankLinks: number): string | null {
  if (pendingBankLinks === 0) return null
  if (pendingBankLinks === 1) {
    return "Removes the bank account link waiting for it."
  }
  return `Removes the ${String(pendingBankLinks)} bank account links waiting for it.`
}

export function ImportDeleteDialog({
  userId,
  sessionId,
  lost,
  pendingBankLinks,
  completed,
  open,
  onOpenChange,
  onDeleted,
}: {
  userId: UserId
  sessionId: ImportSessionId
  lost: string | null
  pendingBankLinks: number
  completed: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}) {
  const removeAsync = useDeleteImportSession(userId).mutateAsync
  const description = [
    lost,
    bankLinkSentence(pendingBankLinks),
    completed ? "Transactions it applied stay in your ledger." : null,
    "This cannot be undone.",
  ]
    .filter((sentence) => sentence !== null)
    .join(" ")

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete this import?"
      description={description}
      confirmLabel="Delete import"
      onConfirm={() =>
        removeAsync({ sessionId }).then(
          () => {
            toast.add({ type: "success", title: "Import deleted" })
            onDeleted()
          },
          () => undefined
        )
      }
    />
  )
}
