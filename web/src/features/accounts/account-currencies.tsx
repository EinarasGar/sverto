import { Link, useNavigate } from "@tanstack/react-router"

import { Figure } from "@/components/figure"
import { DataTable, Section, Stack } from "@/components/primitives"
import type { Holding } from "@/features/portfolio/api"
import { useRequiredBaseAssetId } from "@/features/portfolio/api"
import type { AssetRef } from "@/lib/domain/refs"
import { assetLabel, isCurrencyAsset } from "@/lib/domain/refs"

type CurrencyHolding = Holding & { asset: AssetRef }

function isCurrencyHolding(holding: Holding): holding is CurrencyHolding {
  return holding.asset !== null && isCurrencyAsset(holding.asset)
}

export function AccountCurrencies({
  accountId,
  holdings,
}: {
  accountId: string
  holdings: readonly Holding[]
}) {
  const baseAssetId = useRequiredBaseAssetId()
  const navigate = useNavigate()
  const rows = holdings
    .filter(isCurrencyHolding)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))

  if (rows.every((holding) => holding.assetId === baseAssetId)) return null

  return (
    <Section title="Currencies">
      <DataTable<CurrencyHolding>
        caption="Currencies"
        rows={rows}
        rowKey={(holding) => String(holding.assetId)}
        rowOpen={(holding) => () => {
          void navigate({
            to: "/portfolio/$assetId",
            params: { assetId: String(holding.assetId) },
            search: { account: accountId },
          })
        }}
        columns={[
          {
            id: "currency",
            header: "Currency",
            rowHeader: true,
            cell: (holding) => {
              const ticker = assetLabel(holding.asset)
              const name = holding.asset.name
              return (
                <Stack gap={0}>
                  <Link
                    to="/portfolio/$assetId"
                    params={{ assetId: String(holding.assetId) }}
                    search={{ account: accountId }}
                  >
                    {ticker}
                  </Link>
                  {name === null || name === ticker ? null : (
                    <span data-slot="cell-note">{name}</span>
                  )}
                </Stack>
              )
            },
          },
          {
            id: "amount",
            header: "Amount",
            numeric: true,
            cell: (holding) => (
              <Figure
                value={holding.units}
                currency={assetLabel(holding.asset)}
              />
            ),
          },
          {
            id: "value",
            header: "Value",
            numeric: true,
            showFrom: "stacked",
            cell: (holding) => (
              <Figure value={holding.value} emptyLabel="No exchange rate" />
            ),
          },
        ]}
      />
    </Section>
  )
}
