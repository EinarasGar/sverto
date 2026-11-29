import { useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Button } from "@ui-sdk/react/button"

import { Figure } from "@/components/figure"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import {
  ConfirmDialog,
  Row,
  Section,
  Stack,
  type PickerOption,
} from "@/components/primitives"
import { LoadingState } from "@/components/states"
import { accountLabel } from "@/lib/domain/refs"
import { toFormErrors } from "@/lib/errors"
import { formatDateStamp } from "@/lib/format"
import type { UserId } from "@/lib/query"

import type { LedgerTransactionRow } from "../api"
import { nativeFigureProps } from "../api"
import { DISCARD_BODY, DISCARD_CONFIRM, DISCARD_TITLE } from "../editor/copy"
import { DateField, SelectField, TextField } from "../editor/fields"
import { firstControl, firstInvalidControl } from "../editor/focus"
import { GroupCategoryField } from "../editor/group-parts"

import { useUngroupedSearch } from "./api"
import {
  ADD_TITLE,
  ADDING_TITLE,
  CANCEL,
  CREATE_TITLE,
  DATE_LABEL,
  DESCRIPTION_LABEL,
  EXISTING_MEMBERS_TITLE,
  MEMBER_PICKER_EMPTY,
  MEMBER_PICKER_PLACEHOLDER,
  MEMBERS_EMPTY,
  MEMBERS_LABEL,
  SAVE_ADD,
  SAVE_CREATE,
} from "./copy"
import type { GroupDraft, GroupDraftErrors, GroupDraftField } from "./members"
import {
  groupDraftErrors,
  resolveGroupDraft,
  seedAddDraft,
  seedGroupDraft,
  withMember,
  withoutMember,
} from "./members"
import type { GroupActions } from "./use-group-actions"
import type { GroupComposerController } from "./use-group-composer"

const SERVER_FIELDS: Record<string, GroupDraftField> = {
  description: "description",
  date: "date",
  category_id: "category",
  transactions: "members",
}

interface ServerRefusal {
  readonly fields: GroupDraftErrors
  readonly alert: string | null
}

function serverRefusal(error: unknown): ServerRefusal {
  const form = toFormErrors(error)
  const fields: GroupDraftErrors = {}
  const unplaced = [...form.formErrors]
  for (const [path, messages] of Object.entries(form.fieldErrors)) {
    const field = SERVER_FIELDS[path]
    const message = messages[0]
    if (field !== undefined && message !== undefined) fields[field] = message
    else unplaced.push(...messages)
  }
  return {
    fields,
    alert: unplaced.length === 0 ? null : [...new Set(unplaced)].join(" "),
  }
}

const NO_REFUSAL: ServerRefusal = { fields: {}, alert: null }

function errorList(message: string | undefined): readonly string[] {
  return message === undefined ? [] : [message]
}

function MemberItem({
  row,
  onRemove,
}: {
  row: LedgerTransactionRow
  onRemove?: () => void
}) {
  const meta = [
    formatDateStamp(row.date, { year: "always" }),
    row.account === null ? null : accountLabel(row.account),
    row.typeName,
  ]
    .filter((part) => part !== null && part !== "")
    .join(" · ")

  return (
    <Row render={<li />} justify="between" gap={3} wrap>
      <Stack gap={0}>
        <span>{row.description.primary}</span>
        <span>{meta}</span>
      </Stack>
      <Row gap={3}>
        {row.primaryAmount === null ? (
          <Figure value={null} />
        ) : (
          <Figure
            {...nativeFigureProps(row.primaryAmount)}
            intent={row.figureIntent}
          />
        )}
        {onRemove === undefined ? null : (
          <Button
            aria-label={`Remove ${row.description.primary}`}
            onClick={onRemove}
          >
            Remove
          </Button>
        )}
      </Row>
    </Row>
  )
}

function MemberList({
  members,
  onRemove,
}: {
  members: readonly LedgerTransactionRow[]
  onRemove?: (row: LedgerTransactionRow) => void
}) {
  if (members.length === 0) return <p>{MEMBERS_EMPTY}</p>
  return (
    <Stack render={<ul />} gap={3}>
      {members.map((member) => (
        <MemberItem
          key={member.rowId}
          row={member}
          {...(onRemove === undefined
            ? {}
            : {
                onRemove: () => {
                  onRemove(member)
                },
              })}
        />
      ))}
    </Stack>
  )
}

function MemberPicker({
  userId,
  excluded,
  onPick,
  error,
}: {
  userId: UserId
  excluded: ReadonlySet<string>
  onPick: (row: LedgerTransactionRow) => void
  error: string | undefined
}) {
  const search = useUngroupedSearch(userId)
  const [picks, setPicks] = useState(0)
  const wrapper = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (picks > 0) firstControl(wrapper.current)?.focus()
  }, [picks])

  const available = useMemo(
    () => search.results.filter((row) => !excluded.has(row.transactionId)),
    [search.results, excluded]
  )

  const options = useMemo<PickerOption[]>(
    () =>
      available.map((row) => ({
        value: row.transactionId,
        label: row.description.primary,
        subLabel: [
          formatDateStamp(row.date, { year: "always" }),
          row.account === null ? null : accountLabel(row.account),
        ]
          .filter((part) => part !== null && part !== "")
          .join(" · "),
      })),
    [available]
  )

  // Remounted after each pick so the field empties for the next search.
  return (
    <div data-slot="group-member-picker" ref={wrapper}>
      <SelectField
        key={picks}
        label={MEMBERS_LABEL}
        placeholder={MEMBER_PICKER_PLACEHOLDER}
        emptyLabel={MEMBER_PICKER_EMPTY}
        value=""
        options={options}
        errors={errorList(error)}
        search={{
          query: search.query,
          onQueryChange: search.setQuery,
          pending: search.pending,
          hasMore: search.hasMore,
          onLoadMore: search.loadMore,
          total: search.total,
        }}
        onChange={(next) => {
          const picked = available.find((row) => row.transactionId === next)
          if (picked === undefined) return
          onPick(picked)
          setPicks((count) => count + 1)
        }}
      />
    </div>
  )
}

function GroupComposerForm({
  userId,
  controller,
  actions,
  now,
  onEdited,
  onCancel,
}: {
  userId: UserId
  controller: GroupComposerController
  actions: GroupActions
  now: Date
  onEdited: () => void
  onCancel: () => void
}) {
  const form = useRef<HTMLFormElement>(null)
  const target = controller.target
  const mode = target?.kind ?? "create"
  const [draft, setDraft] = useState<GroupDraft>(() =>
    target?.kind === "add"
      ? seedAddDraft(target.group, target.seed)
      : seedGroupDraft(target?.seed ?? [], now)
  )
  const [submitted, setSubmitted] = useState(false)
  const [refusal, setRefusal] = useState<ServerRefusal>(NO_REFUSAL)

  const shown: GroupDraftErrors = submitted
    ? { ...groupDraftErrors(draft, mode), ...refusal.fields }
    : {}

  const held = useMemo(
    () =>
      target?.kind === "add"
        ? target.group.raw.transactions.map((child) => child.transaction_id)
        : [],
    [target]
  )

  const excluded = useMemo(
    () =>
      new Set([
        ...held,
        ...draft.members.map((member) => member.transactionId),
      ]),
    [held, draft.members]
  )

  const edit = (next: (previous: GroupDraft) => GroupDraft) => {
    setRefusal(NO_REFUSAL)
    setDraft(next)
    onEdited()
  }

  const submit = async () => {
    flushSync(() => {
      setSubmitted(true)
    })
    const resolved = resolveGroupDraft(draft, mode)
    if (resolved === null || target === null) {
      firstInvalidControl(form.current)?.focus()
      return
    }
    const options = {
      onSuccess: controller.close,
      onError: (error: unknown) => {
        flushSync(() => {
          setRefusal(serverRefusal(error))
        })
        firstInvalidControl(form.current)?.focus()
      },
    }
    if (target.kind === "add") {
      await actions.addToGroup(target.group, resolved, options)
      return
    }
    await actions.createGroup(resolved, options)
  }

  const picked = (
    <MemberList
      members={draft.members}
      onRemove={(member) => {
        edit((previous) => withoutMember(previous, member.transactionId))
      }}
    />
  )

  return (
    <Stack
      gap={6}
      render={
        <form
          ref={form}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
          }}
        />
      }
    >
      <Stack gap={4}>
        {refusal.alert === null ? null : <p role="alert">{refusal.alert}</p>}
        <TextField
          label={DESCRIPTION_LABEL}
          value={draft.description}
          errors={errorList(shown.description)}
          onChange={(description) => {
            edit((previous) => ({ ...previous, description }))
          }}
        />
        <DateField
          label={DATE_LABEL}
          value={draft.date}
          {...(shown.date === undefined ? {} : { error: shown.date })}
          onValueChange={(date) => {
            edit((previous) => ({ ...previous, date }))
          }}
        />
        <PanelBoundary pending={<LoadingState label="Loading categories" />}>
          <GroupCategoryField
            userId={userId}
            value={draft.categoryId}
            errors={errorList(shown.category)}
            onChange={(categoryId) => {
              edit((previous) => ({ ...previous, categoryId }))
            }}
          />
        </PanelBoundary>
        <MemberPicker
          userId={userId}
          excluded={excluded}
          error={shown.members}
          onPick={(row) => {
            edit((previous) => withMember(previous, row))
          }}
        />
        {mode === "create" ? picked : null}
      </Stack>

      {target?.kind === "add" ? (
        <>
          <Section title={EXISTING_MEMBERS_TITLE}>
            <MemberList members={target.group.children} />
          </Section>
          <Section title={ADDING_TITLE}>{picked}</Section>
        </>
      ) : null}

      <Row gap={2} wrap>
        <Button type="submit" data-variant="solid" onClick={submit}>
          {mode === "add" ? SAVE_ADD : SAVE_CREATE}
        </Button>
        <Button onClick={onCancel}>{CANCEL}</Button>
      </Row>
    </Stack>
  )
}

export function GroupComposer({
  userId,
  controller,
  actions,
  now,
}: {
  userId: UserId
  controller: GroupComposerController
  actions: GroupActions
  now?: Date
}) {
  const target = controller.target
  const [instance, setInstance] = useState(controller.instanceKey)
  const [edited, setEdited] = useState(false)
  const [discarding, setDiscarding] = useState(false)

  if (instance !== controller.instanceKey) {
    setInstance(controller.instanceKey)
    setEdited(false)
    setDiscarding(false)
  }

  const requestClose = () => {
    if (edited) setDiscarding(true)
    else controller.close()
  }

  return (
    <AdaptiveSheet
      open={controller.isOpen && target !== null}
      onOpenChange={(open) => {
        if (open) controller.setOpen(true)
        else requestClose()
      }}
      title={target?.kind === "add" ? ADD_TITLE : CREATE_TITLE}
    >
      {target === null ? null : (
        <GroupComposerForm
          key={controller.instanceKey}
          userId={userId}
          controller={controller}
          actions={actions}
          now={now ?? new Date()}
          onEdited={() => {
            setEdited(true)
          }}
          onCancel={requestClose}
        />
      )}
      <ConfirmDialog
        open={discarding}
        onOpenChange={setDiscarding}
        title={DISCARD_TITLE}
        description={DISCARD_BODY}
        confirmLabel={DISCARD_CONFIRM}
        onConfirm={controller.close}
      />
    </AdaptiveSheet>
  )
}
