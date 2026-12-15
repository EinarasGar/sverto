import { useId } from "react"
import { Button } from "@ui-sdk/react/button"

import { Figure } from "@/components/figure"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import { DescriptionList, Stack } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { accountLabel } from "@/lib/domain/refs"
import { formatDateStamp } from "@/lib/format"
import type { UserId } from "@/lib/query"

import { nativeFigureProps } from "../api"
import type {
  DecideHeldTransactionVariables,
  HeldCandidate,
  HeldTransaction,
} from "./api"
import { useDecideHeldTransaction } from "./api"

function dateOf(date: Date): string {
  return formatDateStamp(date, { year: "always" })
}

function Candidates({
  held,
  isBusy,
  onSame,
}: {
  held: HeldTransaction
  isBusy: boolean
  onSame: (candidate: HeldCandidate) => void
}) {
  const headingId = useId()
  const several = held.candidates.length > 1

  return (
    <section aria-labelledby={headingId}>
      <Stack gap={2}>
        <h3 id={headingId}>In your ledger</h3>
        <Stack gap={3} render={<ul aria-labelledby={headingId} />}>
          {held.candidates.map((candidate) => (
            <li key={candidate.row.transactionId}>
              <Stack gap={1} align="start">
                <span>{candidate.row.description.primary}</span>
                <span>
                  {dateOf(candidate.row.date)}
                  {candidate.amount === null ? null : " · "}
                  {candidate.amount === null ? null : (
                    <Figure
                      {...nativeFigureProps(candidate.amount)}
                      sign="always"
                    />
                  )}
                </span>
                <Button
                  data-variant="solid"
                  disabled={isBusy}
                  {...(several
                    ? {
                        "aria-label": `Same transaction as ${candidate.row.description.primary}, ${dateOf(candidate.row.date)}`,
                      }
                    : {})}
                  onClick={() => {
                    onSame(candidate)
                  }}
                >
                  Same transaction
                </Button>
              </Stack>
            </li>
          ))}
        </Stack>
      </Stack>
    </section>
  )
}

export function HeldSheet({
  userId,
  held,
  open,
  onOpenChange,
}: {
  userId: UserId
  held: HeldTransaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const decide = useDecideHeldTransaction(userId)

  const onDecide = (variables: DecideHeldTransactionVariables) => {
    decide.mutate(variables, {
      onSuccess: (outcome) => {
        onOpenChange(false)
        toast.add(
          outcome === "outdated"
            ? { type: "info", title: "Already changed" }
            : {
                type: "success",
                title: {
                  same: "Kept as one transaction",
                  different: "Added to your ledger",
                  discard: "Discarded",
                }[variables.decision.decision],
              }
        )
      },
    })
  }

  return (
    <AdaptiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={held?.description ?? "Possible duplicate"}
      footer={
        held === null ? null : held.awaitingApproval ? (
          <>
            <Button
              disabled={decide.isPending}
              onClick={() => {
                onDecide({
                  heldTransactionId: held.id,
                  decision: { decision: "discard" },
                })
              }}
            >
              Discard
            </Button>
            <Button
              data-variant="solid"
              disabled={decide.isPending}
              onClick={() => {
                onDecide({
                  heldTransactionId: held.id,
                  decision: { decision: "different" },
                })
              }}
            >
              Add
            </Button>
          </>
        ) : (
          <Button
            disabled={decide.isPending}
            onClick={() => {
              onDecide({
                heldTransactionId: held.id,
                decision: { decision: "different" },
              })
            }}
          >
            Add as new transaction
          </Button>
        )
      }
    >
      {held === null ? null : (
        <Stack gap={6}>
          <DescriptionList
            items={[
              {
                id: "amount",
                term: "Amount",
                details: (
                  <Figure {...nativeFigureProps(held.amount)} sign="always" />
                ),
              },
              { id: "date", term: "Date", details: dateOf(held.date) },
              {
                id: "account",
                term: "Account",
                details: accountLabel(held.account),
              },
              { id: "from", term: "From", details: held.providerName },
            ]}
          />
          {held.awaitingApproval ? (
            <p>
              Payments from notifications wait for you before they’re added. You
              can change this on the Payment notifications page.
            </p>
          ) : held.candidates.length === 0 ? (
            <p>Nothing in your ledger matches this any more.</p>
          ) : (
            <Candidates
              held={held}
              isBusy={decide.isPending}
              onSame={(candidate) => {
                onDecide({
                  heldTransactionId: held.id,
                  decision: {
                    decision: "same",
                    transaction_id: candidate.row.transactionId,
                  },
                })
              }}
            />
          )}
        </Stack>
      )}
    </AdaptiveSheet>
  )
}
