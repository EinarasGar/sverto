import { useId, useState } from "react"
import { Button } from "@ui-sdk/react/button"

import type { IdentifiableStagedTransaction, ImportBalanceCheck } from "@/api"
import { ConfirmDialog, Section } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { countOf } from "@/lib/format"

import type { ImportSessionParams } from "./api"
import { useApplyImportSession } from "./api"
import {
  DUPLICATES_ID,
  goToPart,
  hasRefusal,
  isOff,
  isUndecidedStart,
  TRANSACTIONS_ID,
  STARTING_BALANCES_ID,
  verbCounts,
  type VerbCounts,
} from "./changes"
import type { SourceCopy } from "./status"

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const WRITES = [
  { verb: "add", label: "to add" },
  { verb: "amend", label: "to correct" },
  { verb: "delete", label: "to delete" },
] as const

// What applying writes, as the card's title: one verb names its transactions, several
// are listed side by side.
function outcomeTitle(counts: VerbCounts): string {
  const writes = WRITES.filter(({ verb }) => counts[verb] > 0)
  const [only] = writes
  if (only === undefined) return "Nothing to add"
  if (writes.length === 1) {
    return `${countOf(counts[only.verb], "transaction")} ${only.label}`
  }
  return capitalise(
    writes
      .map(({ verb, label }) => `${String(counts[verb])} ${label}`)
      .join(", ")
  )
}

function applyLabel(counts: VerbCounts): string {
  const writes = counts.add + counts.amend + counts.delete
  if (writes === 0) return "Apply import"
  if (writes === counts.add) return `Add ${countOf(counts.add, "transaction")}`
  return `Apply ${countOf(writes, "change")}`
}

function confirmSummary({
  counts,
  starting,
  unstageable,
  offAccounts,
  hasBankSource,
  sourceCopy,
}: {
  counts: VerbCounts
  starting: number
  unstageable: number
  offAccounts: number
  hasBankSource: boolean
  sourceCopy: SourceCopy
}): string {
  const writes = [
    counts.add > 0
      ? `adds ${countOf(counts.add, "transaction")}${
          starting > 0 ? ` (${countOf(starting, "starting balance")})` : ""
        }`
      : null,
    counts.amend > 0 ? `corrects ${String(counts.amend)}` : null,
    counts.delete > 0 ? `deletes ${String(counts.delete)}` : null,
  ].filter((part) => part !== null)

  return [
    writes.length === 0
      ? "Nothing to write."
      : `${capitalise(writes.join(", "))}.`,
    counts.skip > 0 ? `${countOf(counts.skip, "row")} skipped.` : null,
    unstageable > 0
      ? `${countOf(unstageable, "group")} that could not be imported ${unstageable === 1 ? "is" : "are"} left out.`
      : null,
    offAccounts > 0
      ? `${countOf(offAccounts, "account")} ${sourceCopy.balancesOff}`
      : null,
    hasBankSource ? "Its bank accounts start syncing." : null,
  ]
    .filter((sentence) => sentence !== null)
    .join(" ")
}

interface Decision {
  readonly label: string
  readonly partId: string
}

// What still needs deciding before the import can be applied, first one first.
function openDecision(
  items: readonly IdentifiableStagedTransaction[]
): Decision | undefined {
  const duplicates = items.filter(
    (item) => item.near_miss_candidates.length > 0
  ).length
  if (duplicates > 0) {
    return {
      label: `Review ${countOf(duplicates, "possible duplicate")}`,
      partId: DUPLICATES_ID,
    }
  }
  const starts = items.filter(isUndecidedStart).length
  if (starts > 0) {
    return {
      label: `Decide ${countOf(starts, "starting balance")}`,
      partId: STARTING_BALANCES_ID,
    }
  }
  const refused = items.filter(hasRefusal).length
  if (refused > 0) {
    return {
      label: `Undo ${countOf(refused, "correction")} that cannot be made`,
      partId: TRANSACTIONS_ID,
    }
  }
  return undefined
}

export function ImportOutcome({
  params,
  items,
  unstageable,
  checks,
  fingerprint,
  hasBankSource,
  sourceCopy,
  statusBlocker,
}: {
  params: ImportSessionParams
  items: readonly IdentifiableStagedTransaction[]
  unstageable: number
  checks: readonly ImportBalanceCheck[]
  // Absent on an import that can no longer be applied.
  fingerprint: string | null
  hasBankSource: boolean
  sourceCopy: SourceCopy
  statusBlocker: string | undefined
}) {
  const reasonId = useId()
  const [confirming, setConfirming] = useState(false)
  const applyAsync = useApplyImportSession(params).mutateAsync

  const counts = verbCounts(items)
  const starting = items.filter(
    (item) => item.kind === "starting_balance" && item.verb === "add"
  ).length
  const offAccounts = checks.filter(isOff).length
  const decision = statusBlocker === undefined ? openDecision(items) : undefined
  const needsConfirm =
    counts.amend > 0 ||
    counts.delete > 0 ||
    offAccounts > 0 ||
    unstageable > 0 ||
    hasBankSource

  const apply = () =>
    fingerprint === null
      ? undefined
      : applyAsync({ fingerprint }).then(
          () => {
            toast.add({ type: "success", title: "Import applied" })
          },
          () => undefined
        )

  const sentences = [
    statusBlocker ?? null,
    starting > 0 ? `Includes ${countOf(starting, "starting balance")}.` : null,
    counts.skip > 0 ? `${countOf(counts.skip, "row")} skipped.` : null,
    unstageable > 0
      ? `${countOf(unstageable, "row")} could not be imported.`
      : null,
    checks.length === 0
      ? null
      : offAccounts === 0
        ? sourceCopy.balancesMatch
        : `${countOf(offAccounts, "account")} ${sourceCopy.balancesOff}`,
  ].filter((sentence) => sentence !== null)

  const action =
    fingerprint === null ? null : decision !== undefined ? (
      <Button
        onClick={() => {
          goToPart(decision.partId)
        }}
      >
        {decision.label}
      </Button>
    ) : (
      <Button
        data-variant="solid"
        disabled={statusBlocker !== undefined}
        focusableWhenDisabled
        pendingAnnouncement="Applying the import"
        {...(statusBlocker === undefined
          ? {}
          : { "aria-describedby": reasonId })}
        onClick={() => {
          if (!needsConfirm) return apply()
          setConfirming(true)
          return undefined
        }}
      >
        {applyLabel(counts)}
      </Button>
    )

  return (
    <div data-slot="import-outcome">
      <Section
        title={outcomeTitle(counts)}
        {...(sentences.length === 0
          ? {}
          : {
              description: <span id={reasonId}>{sentences.join(" ")}</span>,
            })}
        actions={action}
      >
        {null}
      </Section>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Apply this import?"
        description={confirmSummary({
          counts,
          starting,
          unstageable,
          offAccounts,
          hasBankSource,
          sourceCopy,
        })}
        confirmLabel="Apply import"
        destructive={false}
        onConfirm={apply}
      />
    </div>
  )
}
