import { useCallback, useState } from "react"

import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import { isTransactionTypeTag } from "@/lib/domain/transaction-types"
import type { TransactionId } from "@/lib/query"

import type { EditorMode } from "./editor-mode"

export interface TransactionEditorController {
  readonly mode: EditorMode
  readonly isOpen: boolean
  readonly instanceKey: string
  readonly openCreate: (type?: TransactionTypeTag) => void
  readonly openEdit: (transactionId: TransactionId) => void
  readonly setOpen: (open: boolean) => void
}

export function useTransactionEditor(): TransactionEditorController {
  const [mode, setMode] = useState<EditorMode>({ kind: "create" })
  const [isOpen, setIsOpen] = useState(false)
  const [opens, setOpens] = useState(0)

  const open = useCallback((next: EditorMode) => {
    setOpens((value) => value + 1)
    setMode(next)
    setIsOpen(true)
  }, [])

  return {
    mode,
    isOpen,
    instanceKey: `editor-${String(opens)}`,
    // Re-checked because this is handed to onClick, where React passes a click event.
    openCreate: (type) => {
      open(
        isTransactionTypeTag(type)
          ? { kind: "create", type }
          : { kind: "create" }
      )
    },
    openEdit: (transactionId) => {
      open({ kind: "edit", transactionId })
    },
    setOpen: setIsOpen,
  }
}
