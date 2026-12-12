import { useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"

import type {
  AccountMappingAsk,
  AssetMappingAsk,
  IdentifiableImportAsk,
  IdentifiableImportPendingTransaction,
  ImportAnswer,
} from "@/api"
import {
  ConfirmDialog,
  EntityPicker,
  Row,
  Section,
  Stack,
  type PickerOption,
} from "@/components/primitives"
import { AccountEditor, useAccountEditor } from "@/features/accounts"
import { useAccounts } from "@/features/accounts/api"
import { useAssetSearch } from "@/features/assets/api"
import { listingDetail } from "@/lib/domain/refs"

import type { ImportSessionParams } from "./api"
import { useAnswerAsks, useImportPending } from "./api"
import { ImportPendingRows } from "./import-pending"
import { accountPrefill, leaveOutConsequence } from "./link-copy"

function accountAnswer(accountId: string | null): ImportAnswer {
  const answer =
    accountId === null
      ? { kind: "account_mapping", choice: "exclude" }
      : { kind: "account_mapping", choice: "map", account_id: accountId }
  return answer as ImportAnswer
}

function assetAnswer(assetId: number | null): ImportAnswer {
  const answer =
    assetId === null
      ? { kind: "asset_mapping", choice: "exclude" }
      : { kind: "asset_mapping", choice: "map", asset_id: assetId }
  return answer as ImportAnswer
}

function ignore(): void {}

function AccountAnswerRow({
  label,
  description,
  options,
  value,
  onValueChange,
  answering,
  onAnswer,
  onCreate,
}: {
  label: string
  description?: string
  options: readonly PickerOption[]
  value: string | null
  onValueChange: (value: string | null) => void
  answering: boolean
  onAnswer: (accountId: string | null) => Promise<void>
  onCreate: () => void
}) {
  return (
    <Stack gap={2}>
      <Field>
        <FieldLabel>{label}</FieldLabel>
        <EntityPicker
          value={value}
          onValueChange={onValueChange}
          options={options}
          placeholder="Choose an account"
        />
        {description === undefined ? null : (
          <FieldDescription>{description}</FieldDescription>
        )}
      </Field>
      <Row wrap>
        <Button
          data-variant="solid"
          disabled={value === null || answering}
          focusableWhenDisabled
          onClick={() => onAnswer(value)}
        >
          Link account
        </Button>
        <Button disabled={answering} focusableWhenDisabled onClick={onCreate}>
          Create account
        </Button>
        <Button
          disabled={answering}
          focusableWhenDisabled
          onClick={() => onAnswer(null)}
        >
          Leave account out
        </Button>
      </Row>
    </Stack>
  )
}

function AccountQuestion({
  params,
  name,
  asks,
  sourceNames,
  waiting,
}: {
  params: ImportSessionParams
  name: string
  asks: readonly AccountMappingAsk[]
  sourceNames: Readonly<Record<string, string>>
  waiting: readonly IdentifiableImportPendingTransaction[]
}) {
  const accounts = useAccounts(params.userId)
  const answer = useAnswerAsks(params)
  const editor = useAccountEditor()
  const [split, setSplit] = useState(false)
  const [chosen, setChosen] = useState<Record<string, string | null>>({})
  const [creatingFor, setCreatingFor] = useState<readonly AccountMappingAsk[]>(
    []
  )

  const suggested = new Set(
    asks.flatMap((ask) => ask.candidates.map((candidate) => candidate.id))
  )
  const options: PickerOption[] = (accounts.data?.accounts ?? [])
    .filter((account) => !account.hidden || suggested.has(account.accountId))
    .map((account) => ({
      value: account.accountId,
      label: account.name,
      group: suggested.has(account.accountId) ? "Suggested" : "Your accounts",
    }))
    .sort((a, b) =>
      a.group === b.group ? 0 : a.group === "Suggested" ? -1 : 1
    )

  function answerAll(
    targets: readonly AccountMappingAsk[],
    accountId: string | null,
    mayBeSettled = false
  ) {
    return answer
      .mutateAsync({
        answers: targets.map((ask) => ({
          askKey: ask.ask_key,
          answer: accountAnswer(accountId),
        })),
        mayBeSettled,
      })
      .catch(ignore)
  }

  const splittable =
    asks.length > 1 && !asks.some((ask) => ask.answer_covers_all_sources)
  const separate = split && splittable
  const groups = separate ? asks.map((ask) => [ask]) : [asks]
  const question = `Which account is “${name}”?`
  const sources = `In ${asks.map((ask) => sourceNames[ask.source_id] ?? "a file").join(", ")}`

  return (
    <li data-slot="import-question">
      <Stack gap={3}>
        {separate ? (
          <Stack gap={1}>
            <p>{question}</p>
            <p>{sources}</p>
          </Stack>
        ) : null}
        {groups.map((group) => {
          const key = group.map((ask) => ask.ask_key).join("|")
          const value = Object.hasOwn(chosen, key)
            ? (chosen[key] ?? null)
            : (group[0]?.candidates[0]?.id ?? null)
          return (
            <AccountAnswerRow
              key={key}
              label={
                separate
                  ? (sourceNames[group[0]?.source_id ?? ""] ?? "File")
                  : question
              }
              {...(separate ? {} : { description: sources })}
              options={options}
              value={value}
              onValueChange={(next) => {
                setChosen((previous) => ({ ...previous, [key]: next }))
              }}
              answering={answer.isPending}
              onAnswer={(accountId) => answerAll(group, accountId)}
              onCreate={() => {
                setCreatingFor(group)
                editor.openCreate(accountPrefill(name))
              }}
            />
          )
        })}
        {splittable ? (
          <Field>
            <Switch checked={split} onCheckedChange={setSplit}>
              <SwitchThumb />
            </Switch>
            <FieldLabel>Link each file separately</FieldLabel>
          </Field>
        ) : null}
        <ImportPendingRows rows={waiting} subject={name} />
      </Stack>
      <AccountEditor
        userId={params.userId}
        mode={editor.mode}
        open={editor.open}
        onOpenChange={editor.setOpen}
        onCreated={(account) => {
          void answerAll(creatingFor, account.accountId, true)
        }}
      />
    </li>
  )
}

function LeaveAssetOutDialog({
  params,
  ask,
  pending,
  open,
  onOpenChange,
}: {
  params: ImportSessionParams
  ask: AssetMappingAsk
  pending: number
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const answerAsync = useAnswerAsks(params).mutateAsync
  const waiting = useImportPending(params, pending > 0)
  const counting = pending > 0 && waiting.data === undefined && !waiting.isError

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Leave “${ask.raw}” out?`}
      description={
        counting
          ? "Counting the rows this affects…"
          : leaveOutConsequence(
              ask.raw,
              pending > 0 ? (waiting.data ?? null) : []
            )
      }
      confirmLabel="Leave asset out"
      confirmDisabled={counting}
      onConfirm={() =>
        answerAsync({
          answers: [{ askKey: ask.ask_key, answer: assetAnswer(null) }],
        }).catch(ignore)
      }
    />
  )
}

function AssetQuestion({
  params,
  ask,
  pending,
  waiting,
}: {
  params: ImportSessionParams
  ask: AssetMappingAsk
  pending: number
  waiting: readonly IdentifiableImportPendingTransaction[]
}) {
  const answer = useAnswerAsks(params)
  const search = useAssetSearch()
  const [leavingOut, setLeavingOut] = useState(false)
  const [value, setValue] = useState<string | null>(
    ask.candidates[0] === undefined ? null : String(ask.candidates[0].id)
  )

  const candidateIds = new Set(ask.candidates.map((c) => String(c.id)))
  const options: PickerOption[] = [
    ...ask.candidates.map((candidate) => ({
      value: String(candidate.id),
      label: candidate.ticker,
      subLabel: listingDetail(candidate.name, candidate) ?? candidate.name,
      group: "Suggested",
    })),
    ...search.assets
      .filter((asset) => !candidateIds.has(String(asset.assetId)))
      .map((asset) => {
        const subLabel = listingDetail(asset.name, asset)
        return {
          value: String(asset.assetId),
          label: asset.ticker ?? String(asset.assetId),
          ...(subLabel === undefined ? {} : { subLabel }),
          group: "Search results",
        }
      }),
  ]

  return (
    <li data-slot="import-question">
      <Stack gap={2}>
        <Field>
          <FieldLabel>Which asset is “{ask.raw}”?</FieldLabel>
          <EntityPicker
            value={value}
            onValueChange={setValue}
            options={options}
            placeholder="Search assets"
            emptyLabel={search.query === "" ? "" : "No assets match."}
            search={{
              query: search.query,
              onQueryChange: search.setQuery,
              pending: search.pending,
              hasMore: search.hasMore,
              onLoadMore: search.loadMore,
              total: search.total,
            }}
          />
        </Field>
        <Row wrap>
          <Button
            data-variant="solid"
            disabled={value === null || answer.isPending}
            focusableWhenDisabled
            onClick={() => {
              if (value === null) return
              return answer
                .mutateAsync({
                  answers: [
                    { askKey: ask.ask_key, answer: assetAnswer(Number(value)) },
                  ],
                })
                .catch(ignore)
            }}
          >
            Link asset
          </Button>
          {ask.choices.includes("exclude") ? (
            <Button
              disabled={answer.isPending}
              focusableWhenDisabled
              onClick={() => {
                setLeavingOut(true)
              }}
            >
              Leave asset out
            </Button>
          ) : null}
        </Row>
        <ImportPendingRows rows={waiting} subject={ask.raw} />
      </Stack>
      {ask.choices.includes("exclude") ? (
        <LeaveAssetOutDialog
          params={params}
          ask={ask}
          pending={pending}
          open={leavingOut}
          onOpenChange={setLeavingOut}
        />
      ) : null}
    </li>
  )
}

export function ImportQuestions({
  params,
  asks,
  sourceNames,
  pending,
}: {
  params: ImportSessionParams
  asks: readonly IdentifiableImportAsk[]
  sourceNames: Readonly<Record<string, string>>
  pending: number
}) {
  const accountsByName = new Map<string, AccountMappingAsk[]>()
  const assets: AssetMappingAsk[] = []
  for (const ask of asks) {
    if (ask.kind === "account_mapping") {
      accountsByName.set(ask.raw_account, [
        ...(accountsByName.get(ask.raw_account) ?? []),
        ask,
      ])
    } else if (ask.kind === "asset_mapping") {
      assets.push(ask)
    }
  }
  const questions = accountsByName.size + assets.length
  const waiting = useImportPending(params, pending > 0 && questions > 0)
  if (questions === 0) return null
  const waitingOn = (askKeys: readonly string[]) =>
    (waiting.data ?? []).filter((row) =>
      row.blocked_by.some((key) => askKeys.includes(key))
    )

  return (
    <Section
      title={questions === 1 ? "1 question" : `${String(questions)} questions`}
    >
      <ul aria-label="Questions" data-slot="import-questions">
        {[...accountsByName.entries()].map(([name, group]) => (
          <AccountQuestion
            key={name}
            params={params}
            name={name}
            asks={group}
            sourceNames={sourceNames}
            waiting={waitingOn(group.map((ask) => ask.ask_key))}
          />
        ))}
        {assets.map((ask) => (
          <AssetQuestion
            key={ask.ask_key}
            params={params}
            ask={ask}
            pending={pending}
            waiting={waitingOn([ask.ask_key])}
          />
        ))}
      </ul>
    </Section>
  )
}
