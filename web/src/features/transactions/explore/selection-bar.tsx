import { useState } from "react"
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar"
import { XIcon } from "lucide-react"

import { ConfirmDialog } from "@/components/primitives"
import { countOf, formatCount } from "@/lib/format"

import type { GroupingAction } from "../grouping"

import type { SelectionActions, SelectionTargets } from "./selection"

const DELETE_WARNING =
  "They are removed from the ledger and from every balance they feed. This cannot be undone."
const GROUP_DELETE_WARNING =
  "Each group goes with the transactions inside it. This cannot be undone."

export function SelectionBar({
  targets,
  actions,
  grouping,
  isPending,
  onMarkReviewed,
  onGroup,
  onDelete,
  onClear,
}: {
  targets: SelectionTargets
  actions: SelectionActions
  grouping: GroupingAction
  isPending: boolean
  onMarkReviewed: () => void
  onGroup: () => void
  onDelete: () => void
  onClear: () => void
}) {
  const [confirming, setConfirming] = useState(false)

  if (targets.count === 0) return null

  const affected = targets.subjects.length
  const single = affected === 1

  return (
    <div data-slot="ledger-bulk-actions">
      <Toolbar aria-label="Bulk actions">
        <span data-slot="ledger-bulk-count">
          {formatCount(targets.count)} selected
        </span>
        <ToolbarButton
          disabled={isPending || actions.review.isBlocked}
          onClick={onMarkReviewed}
        >
          {actions.review.label}
        </ToolbarButton>
        {grouping.kind === "none" ? null : (
          <ToolbarButton disabled={isPending} onClick={onGroup}>
            {grouping.label}
          </ToolbarButton>
        )}
        <ToolbarButton
          data-variant="destructive"
          disabled={isPending}
          onClick={() => {
            setConfirming(true)
          }}
        >
          Delete
        </ToolbarButton>
        <ToolbarButton data-size="icon-sm" onClick={onClear}>
          <XIcon aria-hidden="true" />
          <span data-slot="visually-hidden">Clear selection</span>
        </ToolbarButton>
      </Toolbar>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={
          single
            ? "Delete this transaction?"
            : `Delete ${countOf(affected, "transaction")}?`
        }
        description={
          targets.groupIds.length > 0 ? GROUP_DELETE_WARNING : DELETE_WARNING
        }
        confirmLabel={
          single
            ? "Delete transaction"
            : `Delete ${countOf(affected, "transaction")}`
        }
        onConfirm={onDelete}
      />
    </div>
  )
}
