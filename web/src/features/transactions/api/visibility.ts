import type { TransactionVisibility } from "@/api"
import type { TransactionId } from "@/lib/query"

export type VisibilityIntent = "markReviewed" | "markUnreviewed"

export type VisibilityTransition =
  | { readonly kind: "write"; readonly to: TransactionVisibility }
  | { readonly kind: "unchanged" }

const UNCHANGED: VisibilityTransition = { kind: "unchanged" }

// The server still stores `hidden`, which nothing acts on and the web no longer sets. A
// transaction left with it reads as an ordinary reviewed one.
export function visibilityTransition(
  current: TransactionVisibility,
  intent: VisibilityIntent
): VisibilityTransition {
  switch (intent) {
    case "markReviewed":
      return current === "ghost" ? { kind: "write", to: "default" } : UNCHANGED
    case "markUnreviewed":
      return current === "ghost" ? UNCHANGED : { kind: "write", to: "ghost" }
  }
}

export function inverseIntent(intent: VisibilityIntent): VisibilityIntent {
  switch (intent) {
    case "markReviewed":
      return "markUnreviewed"
    case "markUnreviewed":
      return "markReviewed"
  }
}

export interface VisibilitySubject {
  readonly transactionId: TransactionId
  readonly visibility: TransactionVisibility
}

export interface VisibilityWrite {
  readonly visibility: TransactionVisibility
  readonly transactionIds: readonly TransactionId[]
}

export interface VisibilityPlan {
  readonly intent: VisibilityIntent
  readonly writes: readonly VisibilityWrite[]
}

export function planVisibility(
  subjects: readonly VisibilitySubject[],
  intent: VisibilityIntent
): VisibilityPlan {
  const writes = new Map<TransactionVisibility, TransactionId[]>()

  for (const subject of subjects) {
    const transition = visibilityTransition(subject.visibility, intent)
    if (transition.kind !== "write") continue
    const written = writes.get(transition.to)
    if (written === undefined) {
      writes.set(transition.to, [subject.transactionId])
    } else {
      written.push(subject.transactionId)
    }
  }

  return {
    intent,
    writes: [...writes].map(([visibility, transactionIds]) => ({
      visibility,
      transactionIds,
    })),
  }
}

export function writtenSubjects(plan: VisibilityPlan): VisibilitySubject[] {
  return plan.writes.flatMap((write) =>
    write.transactionIds.map((transactionId) => ({
      transactionId,
      visibility: write.visibility,
    }))
  )
}
