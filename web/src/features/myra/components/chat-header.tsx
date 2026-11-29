import { Fragment } from "react"

import { Figure } from "@/components/figure"
import { EmptyState } from "@/components/states"
import { useAiFeaturesEnabled } from "@/features/ai-features"

import type { UsageView } from "../api"
import { EMPTY_BODY, EMPTY_HEADLINE, SUGGESTIONS } from "../copy"

const NEAR_LIMIT_SHARE = 0.8

export function QuotaNote({ usage }: { usage: UsageView | undefined }) {
  const aiFeaturesEnabled = useAiFeaturesEnabled()
  const windows = (usage?.windows ?? []).filter(
    (window) =>
      window.usedShare !== null && window.usedShare >= NEAR_LIMIT_SHARE
  )
  if (!aiFeaturesEnabled || windows.length === 0) return null

  return (
    <p data-slot="myra-usage">
      {windows.map((window, index) => (
        <Fragment key={window.label}>
          {index === 0 ? null : " "}
          {window.label} limit{" "}
          <Figure
            value={window.usedShare}
            kind="percent"
            scale="ratio"
            decimals={0}
          />{" "}
          used.
        </Fragment>
      ))}
    </p>
  )
}

export function ChatEmptyState({
  onSuggestion,
}: {
  onSuggestion: (prompt: string) => void
}) {
  return (
    <div data-slot="myra-empty">
      <EmptyState
        headline={EMPTY_HEADLINE}
        body={EMPTY_BODY}
        actions={SUGGESTIONS.map((suggestion) => ({
          label: suggestion,
          onClick: () => {
            onSuggestion(suggestion)
          },
        }))}
      />
    </div>
  )
}
