import { useState } from "react"

import type { TransactionId, UserId } from "@/lib/query"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"

import type { LedgerGroupRow, LedgerTransactionRow } from "../api"
import type { EditorMode, TransactionEditorController } from "../editor"
import { useEditorPanel, useGroupEditorPanel } from "../editor"
import type { DrawerCursorProps } from "./drawer-panel"
import { useDrawerPanel } from "./drawer-panel"
import { useGroupDrawerPanel } from "./group-panel"

export interface TransactionPanelGroupProps {
  readonly label?: string | null
  readonly isWriting?: boolean
  readonly onAddToGroup?: (row: LedgerTransactionRow) => void
  readonly onRemoveFromGroup?: (row: LedgerTransactionRow) => void
  readonly onAddChild?: (group: LedgerGroupRow) => void
  readonly onRemoveChild?: (
    child: LedgerTransactionRow,
    group: LedgerGroupRow
  ) => void
}

export interface TransactionPanelViewProps {
  readonly transactionId: TransactionId | null
  // A group has no id the detail endpoint answers to, so it arrives whole.
  readonly groupRow?: LedgerGroupRow | null
  readonly open: boolean
  readonly row?: LedgerTransactionRow | null
  readonly cursor?: DrawerCursorProps
  readonly group?: TransactionPanelGroupProps
  readonly onOpenChange: (open: boolean) => void
  readonly onOpenTransaction?: (transactionId: TransactionId) => void
  readonly onDeleted?: (transactionId: TransactionId) => void
}

export interface TransactionPanelProps {
  userId: UserId
  view: TransactionPanelViewProps
  editor: TransactionEditorController
  onSaved?: (mode: EditorMode) => void
}

type PanelKind = "groupEditor" | "group" | "editor" | "detail"

// One sheet, four contents: editing swaps what the open sheet shows, so closing a form
// falls back to the detail instead of stacking a second dialog over it.
export function TransactionPanel({
  userId,
  view,
  editor,
  onSaved,
}: TransactionPanelProps) {
  const groupRow = view.groupRow ?? null
  const showsGroup = groupRow !== null
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const editingGroup = showsGroup && editingGroupId === groupRow.groupId
  const editing = editor.isOpen && !showsGroup
  const group = view.group ?? {}

  const editorPanel = useEditorPanel({
    userId,
    mode: editor.mode,
    open: editing,
    onOpenChange: editor.setOpen,
    resetKey: editor.instanceKey,
    ...(onSaved === undefined ? {} : { onSaved }),
  })

  const groupEditorPanel = useGroupEditorPanel({
    userId,
    group: groupRow,
    open: editingGroup,
    onOpenChange: (next) => {
      if (!next) setEditingGroupId(null)
    },
    // A saved group closes the whole sheet so its Undo toast is not left behind a modal.
    onSaved: () => {
      setEditingGroupId(null)
      view.onOpenChange(false)
    },
  })

  const groupPanel = useGroupDrawerPanel({
    userId,
    group: groupRow,
    onOpenChange: view.onOpenChange,
    onEdit: () => {
      if (groupRow !== null) setEditingGroupId(groupRow.groupId)
    },
    isGroupWriting: group.isWriting ?? false,
    ...(view.onOpenTransaction === undefined
      ? {}
      : { onOpenChild: view.onOpenTransaction }),
    ...(group.onAddChild === undefined ? {} : { onAddChild: group.onAddChild }),
    ...(group.onRemoveChild === undefined
      ? {}
      : { onRemoveChild: group.onRemoveChild }),
  })

  const drawerPanel = useDrawerPanel({
    userId,
    transactionId: view.transactionId,
    open: view.open && !editing && !showsGroup,
    onOpenChange: view.onOpenChange,
    row: view.row ?? null,
    ...(view.cursor === undefined ? {} : { cursor: view.cursor }),
    groupLabel: group.label ?? null,
    isGroupWriting: group.isWriting ?? false,
    ...(group.onAddToGroup === undefined
      ? {}
      : { onAddToGroup: group.onAddToGroup }),
    ...(group.onRemoveFromGroup === undefined
      ? {}
      : { onRemoveFromGroup: group.onRemoveFromGroup }),
    onEdit: editor.openEdit,
    ...(view.onDeleted === undefined ? {} : { onDeleted: view.onDeleted }),
  })

  const sheetOpen = editing || view.open
  const current: PanelKind = showsGroup
    ? editingGroup
      ? "groupEditor"
      : "group"
    : editing
      ? "editor"
      : "detail"
  // A closing sheet keeps what it was showing while it slides away, instead of swapping to
  // an empty detail view on the way out.
  const [shown, setShown] = useState<PanelKind>(current)
  if (sheetOpen && shown !== current) setShown(current)
  const panel = {
    groupEditor: groupEditorPanel,
    group: groupPanel,
    editor: editorPanel,
    detail: drawerPanel,
  }[sheetOpen ? current : shown]

  return (
    <AdaptiveSheet
      open={sheetOpen}
      onOpenChange={(next) => {
        if (next) return
        if (editing) {
          editorPanel.requestClose()
          return
        }
        if (editingGroup) {
          groupEditorPanel.requestClose()
          return
        }
        view.onOpenChange(false)
      }}
      title={panel.title}
      description={"description" in panel ? panel.description : undefined}
      {...(panel.initialFocus === undefined
        ? {}
        : { initialFocus: panel.initialFocus })}
      headerActions={panel.headerActions}
      footer={panel.footer}
    >
      {panel.body}
    </AdaptiveSheet>
  )
}
