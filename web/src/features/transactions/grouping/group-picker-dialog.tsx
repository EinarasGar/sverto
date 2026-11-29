import { useMemo, useState } from "react"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"

import {
  EntityPicker,
  Row,
  Stack,
  type PickerOption,
} from "@/components/primitives"
import { getErrorMessage } from "@/lib/errors"
import { countOf, formatDateStamp } from "@/lib/format"
import type { UserId } from "@/lib/query"

import type { LedgerGroupRow, LedgerTransactionRow } from "../api"

import { useGroupSearch } from "./api"
import {
  ADD_TITLE,
  CANCEL,
  GROUP_PICKER_EMPTY,
  GROUP_PICKER_LABEL,
  GROUP_PICKER_PLACEHOLDER,
  SAVE_ADD,
} from "./copy"
import type { GroupActions } from "./use-group-actions"

function groupOption(group: LedgerGroupRow): PickerOption {
  return {
    value: group.groupId,
    label: group.description.primary,
    subLabel: `${formatDateStamp(group.date, { year: "always" })} · ${countOf(group.childCount, "transaction")}`,
  }
}

export function GroupPickerDialog({
  userId,
  row,
  open,
  onOpenChange,
  actions,
}: {
  userId: UserId
  row: LedgerTransactionRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
  actions: GroupActions
}) {
  const [groupId, setGroupId] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const search = useGroupSearch(userId, { enabled: open })

  const options = useMemo(
    () => search.results.map(groupOption),
    [search.results]
  )
  const picked =
    search.results.find((group) => group.groupId === groupId) ?? null

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setGroupId(null)
          setFailure(null)
        }
        onOpenChange(next)
      }}
    >
      <DialogBackdrop />
      <DialogContent>
        <Stack gap={4}>
          <DialogTitle>{ADD_TITLE}</DialogTitle>
          {failure === null ? null : <p role="alert">{failure}</p>}
          <EntityPicker
            label={GROUP_PICKER_LABEL}
            value={groupId}
            options={options}
            placeholder={GROUP_PICKER_PLACEHOLDER}
            emptyLabel={GROUP_PICKER_EMPTY}
            onValueChange={setGroupId}
            search={{
              query: search.query,
              onQueryChange: search.setQuery,
              pending: search.pending,
              hasMore: search.hasMore,
              onLoadMore: search.loadMore,
              total: search.total,
            }}
          />
          <Row gap={2} justify="end">
            <DialogClose>{CANCEL}</DialogClose>
            <DialogClose
              data-variant="solid"
              disabled={picked === null || row === null}
              action={async () => {
                if (picked === null || row === null) return
                setFailure(null)
                const saved = await actions.addToGroup(
                  picked,
                  {
                    description: picked.raw.description,
                    date: picked.raw.date,
                    categoryId: picked.raw.category_id,
                    members: [row],
                  },
                  {
                    onError: (error) => {
                      setFailure(getErrorMessage(error))
                    },
                  }
                )
                // A rejection keeps the dialog open after a failed write.
                if (!saved) throw new Error("Group not saved")
              }}
            >
              {SAVE_ADD}
            </DialogClose>
          </Row>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}
