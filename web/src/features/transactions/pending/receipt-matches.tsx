import { useId } from "react"
import { Button } from "@ui-sdk/react/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip"

import { Figure } from "@/components/figure"
import { Stack } from "@/components/primitives"
import { accountLabel } from "@/lib/domain/refs"
import { formatDateStamp } from "@/lib/format"
import type { QuickUploadId, TransactionId, UserId } from "@/lib/query"

import type { LedgerTransactionRow } from "../api"
import { nativeFigureProps } from "../api"
import type { ReceiptMergeDraft } from "./api"
import { useQuickUploadMatches } from "./api"

const MERGE_UNAVAILABLE =
  "The receipt is missing a date, a category or an amount, so it cannot be merged."

function mergeHint(draft: ReceiptMergeDraft): string {
  return draft.lines.length > 1
    ? `Merging splits the transaction into the receipt's ${String(draft.lines.length)} lines and takes the receipt's date. Its account and total stay.`
    : "Merging replaces the transaction's description, category and date with the receipt's. Its account and amount stay."
}

function matchDate(match: LedgerTransactionRow): string {
  return formatDateStamp(match.date, { year: "always" })
}

function matchAmount(match: LedgerTransactionRow) {
  return match.primaryAmount === null ? null : (
    <Figure {...nativeFigureProps(match.primaryAmount)} sign="always" />
  )
}

function MergeButton({
  match,
  draft,
  isBusy,
  onMerge,
}: {
  match: LedgerTransactionRow
  draft: ReceiptMergeDraft | null
  isBusy: boolean
  onMerge: (transactionId: TransactionId) => void
}) {
  const label = `Merge receipt into ${match.description.primary}, ${matchDate(match)}`
  if (draft === null) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              data-variant="solid"
              aria-label={label}
              disabled
              focusableWhenDisabled
            />
          }
        >
          Merge receipt
        </TooltipTrigger>
        <TooltipContent>{MERGE_UNAVAILABLE}</TooltipContent>
      </Tooltip>
    )
  }
  return (
    <Button
      data-variant="solid"
      aria-label={label}
      disabled={isBusy}
      onClick={() => {
        onMerge(match.transactionId)
      }}
    >
      Merge receipt
    </Button>
  )
}

export function ReceiptMatches({
  userId,
  quickUploadId,
  draft,
  isBusy,
  onMerge,
}: {
  userId: UserId
  quickUploadId: QuickUploadId
  draft: ReceiptMergeDraft | null
  isBusy: boolean
  onMerge: (transactionId: TransactionId) => void
}) {
  const matches = useQuickUploadMatches(userId, quickUploadId)
  const headingId = useId()
  if (matches.length === 0) return null

  const title =
    matches.length === 1 ? "Matching transaction" : "Matching transactions"
  const mergeButton = (match: LedgerTransactionRow) => (
    <MergeButton
      match={match}
      draft={draft}
      isBusy={isBusy}
      onMerge={onMerge}
    />
  )

  return (
    <section data-slot="receipt-matches" aria-labelledby={headingId}>
      <Stack gap={2}>
        <h3 id={headingId}>{title}</h3>
        <Stack gap={3} render={<ul aria-labelledby={headingId} />}>
          {matches.map((match) => (
            <li key={match.transactionId}>
              <Stack gap={1} align="start">
                <span>{match.description.primary}</span>
                <span>
                  {[
                    match.account === null ? null : accountLabel(match.account),
                    matchDate(match),
                  ]
                    .filter((part) => part !== null)
                    .join(" · ")}
                  {match.primaryAmount === null ? null : " · "}
                  {matchAmount(match)}
                </span>
                {mergeButton(match)}
              </Stack>
            </li>
          ))}
        </Stack>
        {draft === null ? null : <p>{mergeHint(draft)}</p>}
      </Stack>
    </section>
  )
}
