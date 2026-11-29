import type {
  IdentifiableImportAsk,
  ImportClassification,
  ImportSessionStatus,
} from "@/api"
import { DataTable, Section } from "@/components/primitives"
import { ErrorState, LoadingState } from "@/components/states"
import { toLookupIndex } from "@/features/transactions/api"
import { formatDateStamp } from "@/lib/format"

import type { ImportSessionParams } from "./api"
import { useAnswerAsks, useImportItems, usePinImportItems } from "./api"
import {
  accountNames,
  isUndecidedStart,
  type AnswerAsk,
  type PinItems,
} from "./changes"
import { ImportBalances } from "./import-balances"
import { ImportDuplicates } from "./import-duplicates"
import { ImportOutcome } from "./import-outcome"
import { ImportStartingBalances } from "./import-starting-balances"
import { ImportTransactions } from "./import-transactions"
import { applyBlocker, type OpenInput, type SourceCopy } from "./status"

export type BalanceAsk = Extract<
  IdentifiableImportAsk,
  { kind: "no_checkpoint" }
>

function ignore(): void {}

// What the import would write, in the order it asks to be read: the outcome and its
// Apply button, then whatever still needs a decision, then the proof and the rows.
export function ImportItems({
  params,
  status,
  classification,
  balanceAsks,
  sourceCopy,
  editable,
  hasBankSource,
  openInput,
}: {
  params: ImportSessionParams
  status: ImportSessionStatus
  classification: ImportClassification
  balanceAsks: readonly BalanceAsk[]
  sourceCopy: SourceCopy
  editable: boolean
  hasBankSource: boolean
  openInput: OpenInput
}) {
  const classified = classification.status === "classified"
  const query = useImportItems(params, classified)
  const pin = usePinImportItems(params)
  const answer = useAnswerAsks(params)
  const data = query.data
  if (!classified) return null
  if (data === undefined) {
    return (
      <Section title="Transactions">
        {query.isError ? (
          <ErrorState
            headingLevel="none"
            headline="The changes could not be loaded."
            actions={[
              {
                label: "Try again",
                onClick: () => {
                  void query.refetch()
                },
              },
            ]}
          />
        ) : (
          <LoadingState label="Loading changes" />
        )}
      </Section>
    )
  }
  if (!data.ready) return null
  const statusBlocker = editable ? applyBlocker(status, openInput) : undefined
  // Until the questions are answered there may be nothing staged yet, and nothing to say.
  if (statusBlocker !== undefined && data.items.length === 0) return null

  const lookup = toLookupIndex(data.lookup_tables)
  const busy = pin.isPending || answer.isPending
  const onPin: PinItems = (itemIds, verb, candidateId) =>
    pin
      .mutateAsync({
        itemIds,
        verb,
        ...(candidateId === undefined ? {} : { candidateId }),
      })
      .catch(ignore)
  const onAnswer: AnswerAsk = (askKey, reply) =>
    answer.mutateAsync({ answers: [{ askKey, answer: reply }] }).catch(ignore)

  return (
    <>
      <ImportOutcome
        params={params}
        items={data.items}
        unstageable={data.unstageable.length}
        checks={data.balance_checks?.checks ?? []}
        fingerprint={editable ? (data.fingerprint ?? null) : null}
        hasBankSource={hasBankSource}
        sourceCopy={sourceCopy}
        statusBlocker={statusBlocker}
      />
      <ImportDuplicates
        items={data.items.filter(
          (item) => item.near_miss_candidates.length > 0
        )}
        lookup={lookup}
        editable={editable}
        busy={busy}
        onPin={onPin}
      />
      {editable ? (
        <ImportStartingBalances
          items={data.items.filter(isUndecidedStart)}
          lookup={lookup}
          busy={busy}
          onPin={onPin}
        />
      ) : null}
      {data.balance_checks === null ||
      data.balance_checks === undefined ? null : (
        <ImportBalances
          params={params}
          balanceChecks={data.balance_checks}
          balanceAsks={balanceAsks}
          items={data.items}
          lookup={lookup}
          sourceCopy={sourceCopy}
          editable={editable}
          busy={busy}
          onPin={onPin}
          onAnswer={onAnswer}
        />
      )}
      {data.unstageable.length > 0 ? (
        <Section title="Could not import">
          <DataTable
            caption="Could not import"
            rows={data.unstageable}
            rowKey={(group) => group.id}
            columns={[
              {
                id: "row",
                header: "Row",
                rowHeader: true,
                cell: (group) => group.description ?? "No description",
              },
              {
                id: "date",
                header: "Date",
                showFrom: "stacked",
                cell: (group) => formatDateStamp(group.date),
              },
              {
                id: "reason",
                header: "Reason",
                cell: (group) => (
                  <span data-slot="cell-note">{group.reason}</span>
                ),
              },
            ]}
          />
        </Section>
      ) : null}
      {data.read_as_owed.length > 0 ? (
        <div role="note" data-slot="alert">
          <div data-slot="alert-title">Read as money owed</div>
          <div data-slot="alert-description">
            {accountNames(lookup, data.read_as_owed)}
          </div>
        </div>
      ) : null}
      {data.items.length > 0 ? (
        <ImportTransactions
          items={data.items}
          lookup={lookup}
          editable={editable}
          busy={busy}
          onPin={onPin}
          onAnswer={onAnswer}
        />
      ) : null}
    </>
  )
}
