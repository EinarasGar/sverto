import { ConfirmDialog } from "@/components/primitives"
import type { AccountId, UserId } from "@/lib/query"

import { accountDeactivatedToast } from "./account-toasts"
import { useDeleteAccount } from "./api"
import { DEACTIVATE_ACCOUNT } from "./copy"

export interface DeletableAccount {
  readonly accountId: AccountId
  readonly name: string
}

// The API cannot reactivate an account, so this asks first instead of offering Undo.
export function AccountDeleteDialog({
  userId,
  account,
  open,
  onOpenChange,
  onDeleted,
}: {
  userId: UserId
  account: DeletableAccount | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: (accountId: AccountId) => void
}) {
  const remove = useDeleteAccount(userId)

  return (
    <ConfirmDialog
      open={open && account !== null}
      onOpenChange={onOpenChange}
      title={`Deactivate ${account?.name ?? "this account"}?`}
      description="It leaves your accounts list and every picker, while its transactions stay in the ledger and its balance still counts toward net worth. This cannot be undone."
      confirmLabel={DEACTIVATE_ACCOUNT}
      onConfirm={() => {
        if (account === null) return
        return remove.mutateAsync({ accountId: account.accountId }).then(
          () => {
            accountDeactivatedToast(account.name)
            onDeleted?.(account.accountId)
          },
          () => undefined
        )
      }}
    />
  )
}
