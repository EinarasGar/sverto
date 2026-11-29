import { useCallback, useState } from "react"

import type { AccountId } from "@/lib/query"

import type { AccountEditorMode, AccountPrefill } from "./account-editor"

export interface AccountEditorController {
  readonly mode: AccountEditorMode
  readonly open: boolean
  readonly openCreate: (prefill?: AccountPrefill) => void
  readonly openEdit: (accountId: AccountId) => void
  readonly setOpen: (open: boolean) => void
}

// The mode outlives the close so the save toast's Undo still has its account.
export function useAccountEditor(): AccountEditorController {
  const [mode, setMode] = useState<AccountEditorMode>({ kind: "create" })
  const [open, setOpen] = useState(false)

  const openCreate = useCallback((prefill?: AccountPrefill) => {
    setMode(
      prefill === undefined ? { kind: "create" } : { kind: "create", prefill }
    )
    setOpen(true)
  }, [])

  const openEdit = useCallback((accountId: AccountId) => {
    setMode({ kind: "edit", accountId })
    setOpen(true)
  }, [])

  return { mode, open, openCreate, openEdit, setOpen }
}
