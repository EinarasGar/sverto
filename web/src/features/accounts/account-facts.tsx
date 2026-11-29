import { useState } from "react"
import { Button } from "@ui-sdk/react/button"

import type { AccountIdentifier } from "@/api"
import { Figure } from "@/components/figure"
import {
  DescriptionList,
  Row,
  Section,
  type DescriptionItem,
} from "@/components/primitives"
import type {
  AccountHoldings,
  PortfolioOverviewView,
} from "@/features/portfolio/api"
import { isCurrencyAssetType } from "@/lib/domain/refs"
import { formatPercent } from "@/lib/format"

import { IDENTIFIER_KIND_LABELS } from "./account-form"
import type { AccountDetail } from "./api"
import { holdingsBalance, maskIdentifier } from "./presentation"

function IdentifierValue({ identifier }: { identifier: AccountIdentifier }) {
  const [revealed, setRevealed] = useState(false)

  if (identifier.kind === "card_last4") return maskIdentifier(identifier)

  return (
    <Row gap={2} wrap>
      <span>{revealed ? identifier.value : maskIdentifier(identifier)}</span>
      <Button
        onClick={() => {
          setRevealed((previous) => !previous)
        }}
      >
        {revealed ? "Hide" : "Show"}
        <span data-slot="visually-hidden">
          {" "}
          {IDENTIFIER_KIND_LABELS[identifier.kind]}
        </span>
      </Button>
    </Row>
  )
}

export function AccountFacts({
  account,
  overview,
  shared,
}: {
  account: AccountDetail
  overview: PortfolioOverviewView
  shared: AccountHoldings | undefined
}) {
  const { totals } = overview
  const priced = overview.positions.some(
    (position) => !isCurrencyAssetType(position.asset?.assetTypeId)
  )

  const items: DescriptionItem[] = [
    ...(account.isJoint
      ? [
          {
            id: "share",
            term: `Your ${formatPercent(account.ownershipSharePercent, { scale: "percent", decimals: 0 })} share`,
            details: <Figure value={holdingsBalance(shared)} />,
          },
        ]
      : []),
    ...(priced
      ? [
          {
            id: "cost-basis",
            term: "Cost basis",
            details: <Figure value={totals.totalCostBasis} />,
          },
          {
            id: "unrealised",
            term: "Unrealised gain",
            details: (
              <Figure value={totals.unrealisedGains} intent="gainLoss" />
            ),
          },
          {
            id: "return",
            term: "Return",
            details: (
              <Figure
                value={totals.returnRatio}
                kind="percent"
                scale="ratio"
                intent="gainLoss"
              />
            ),
          },
          {
            id: "fees",
            term: "Fees",
            details: <Figure value={totals.totalFees} />,
          },
        ]
      : []),
    ...account.identifiers.map((identifier) => ({
      id: `${identifier.kind}-${identifier.value}`,
      term: IDENTIFIER_KIND_LABELS[identifier.kind],
      details: <IdentifierValue identifier={identifier} />,
    })),
  ]
  if (items.length === 0) return null

  return (
    <Section title="Details">
      <DescriptionList items={items} />
    </Section>
  )
}
