import { useNavigate } from "@tanstack/react-router"
import { InfoIcon } from "lucide-react"

import { useBaseCurrency } from "@/auth"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import {
  readKeySet,
  useSearchState,
  writeKeySet,
} from "@/components/layout/search-state"
import { PageHeader, Stack } from "@/components/primitives"
import { EmptyState, LoadingState } from "@/components/states"
import { ratelessNotice } from "@/features/accounts/presentation"

import { HoldingsTables, LiabilitiesTable } from "./holdings-table"
import {
  nextSort,
  readSort,
  writeSort,
  type HoldingsSortKey,
} from "./holdings-view"
import { NetWorthHero } from "./net-worth-hero"
import { useHoldingsSummary } from "./use-holdings-summary"

function PortfolioBody() {
  const baseCurrency = useBaseCurrency()
  const navigate = useNavigate()
  const { holdings, summary } = useHoldingsSummary()

  const [sort, setSort] = useSearchState("sort", readSort, writeSort)
  const [expanded, setExpanded] = useSearchState(
    "expand",
    readKeySet,
    writeKeySet
  )

  if (summary.rows.length === 0 && summary.liabilities.length === 0) {
    return (
      <EmptyState
        headline="No holdings yet"
        actions={[
          {
            label: "Add account",
            kind: "primary",
            onClick: () => {
              void navigate({ to: "/accounts" })
            },
          },
        ]}
      />
    )
  }

  const changeSort = (key: HoldingsSortKey) => {
    setSort(nextSort(sort, key))
  }

  const toggle = (key: string) => {
    const next = new Set(expanded)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setExpanded(next)
  }

  return (
    <Stack gap={8}>
      {holdings.ratelessCount > 0 ? (
        <div role="status" data-slot="alert">
          <InfoIcon />
          <div data-slot="alert-title">
            {ratelessNotice(holdings.ratelessCount, baseCurrency)}
          </div>
        </div>
      ) : null}
      <HoldingsTables
        summary={summary}
        sort={sort}
        onSort={changeSort}
        expanded={expanded}
        onToggle={toggle}
      />
      {summary.liabilities.length === 0 ? null : (
        <LiabilitiesTable
          rows={summary.liabilities}
          total={summary.liabilitiesTotal}
        />
      )}
    </Stack>
  )
}

export function PortfolioScreen() {
  return (
    <div data-slot="portfolio">
      <Stack gap={6}>
        <PageHeader title="Portfolio" />
        <NetWorthHero size="tall" />
        <PanelBoundary pending={<LoadingState label="Loading holdings" />}>
          <PortfolioBody />
        </PanelBoundary>
      </Stack>
    </div>
  )
}
