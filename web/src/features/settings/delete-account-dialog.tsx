import { useNavigate } from "@tanstack/react-router"

import { useAuth, useUserId } from "@/auth"
import { ConfirmDialog } from "@/components/primitives"

import { useDeleteUser } from "./api/mutations"

const WHAT_GOES =
  "accounts, transactions, custom assets, your categories, Myra chats, bank connections and uploaded files. This cannot be undone."

export function DeleteAccountDialog({
  username,
  open,
  onOpenChange,
}: {
  username: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const remove = useDeleteUser(userId)

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete your Sverto account?"
      description={
        username === null
          ? `This permanently deletes your Sverto account and everything in it: ${WHAT_GOES}`
          : `This permanently deletes the Sverto account ${username} and everything in it: ${WHAT_GOES}`
      }
      confirmLabel="Delete Sverto account"
      onConfirm={async () => {
        await remove.mutateAsync()
        await signOut()
        await navigate({ to: "/login" })
      }}
    />
  )
}
