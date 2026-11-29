import { startTransition, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { ChevronRightIcon } from "lucide-react"

import { useBaseCurrency, useUserId } from "@/auth"
import {
  HeroChart,
  HeroChartSkeleton,
  type ChartPeriod,
} from "@/components/chart"
import { Figure } from "@/components/figure"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { usePeriodSearch } from "@/components/layout/search-state"
import {
  DataTable,
  DescriptionList,
  PageHeader,
  PageHeaderBackLink,
  Section,
  Stack,
  type DescriptionItem,
} from "@/components/primitives"
import { EmptyState } from "@/components/states"
import { RecentTransactions } from "@/features/dashboard"
import type { Holding, HoldingsView } from "@/features/portfolio/api"
import {
  foldHoldings,
  historyChartPoints,
  useAccountPortfolioHistorySuspense,
  usePortfolioHistorySuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import { propertiesQueryOptions } from "@/features/properties/api"
import type { LedgerFilterToken } from "@/features/transactions/api"
import { accountTypeTaxonomy } from "@/lib/domain/accounts"
import type { AssetRef } from "@/lib/domain/refs"
import { accountLabel } from "@/lib/domain/refs"

interface CurrencyChartProps {
  assetId: number
  ticker: string
  units: number
  period: ChartPeriod
  onPeriodChange: (next: ChartPeriod) => void
}

function CurrencyHeroChart({
  points,
  ticker,
  units,
  period,
  onPeriodChange,
}: Omit<CurrencyChartProps, "assetId"> & {
  points: ReturnType<typeof historyChartPoints>
}) {
  return (
    <HeroChart
      data={points}
      value={units}
      currency={ticker}
      label={`${ticker} held`}
      size="tall"
      period={period}
      onPeriodChange={onPeriodChange}
      emptyLabel="No history in this period"
    />
  )
}

function PortfolioCurrencyChart({ assetId, ...props }: CurrencyChartProps) {
  const series = usePortfolioHistorySuspense({
    userId: useUserId(),
    defaultAssetId: assetId,
    range: props.period,
    assetId,
    excludeLiabilities: true,
  })
  return <CurrencyHeroChart points={historyChartPoints(series)} {...props} />
}

function AccountCurrencyChart({
  accountId,
  assetId,
  ...props
}: CurrencyChartProps & { accountId: string }) {
  const series = useAccountPortfolioHistorySuspense({
    userId: useUserId(),
    accountId,
    defaultAssetId: assetId,
    range: props.period,
    assetId,
  })
  return <CurrencyHeroChart points={historyChartPoints(series)} {...props} />
}

export function CurrencyScreen({
  asset,
  holdings,
  accountId,
}: {
  asset: AssetRef
  holdings: HoldingsView
  accountId?: string | undefined
}) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const baseCurrency = useBaseCurrency()
  const navigate = useNavigate()
  const { data: properties } = useQuery(propertiesQueryOptions(userId))
  const [period, setPeriod] = usePeriodSearch()

  const assetId = asset.assetId
  const ticker = asset.ticker ?? String(assetId)
  const entry = useMemo(
    () => foldHoldings(holdings, properties).assetsById[assetId],
    [holdings, properties, assetId]
  )
  const accounts = useMemo(
    () => [...(entry?.holdings ?? [])].sort((a, b) => b.units - a.units),
    [entry]
  )
  const inAccount =
    accountId === undefined ? undefined : holdings.byAccountId[accountId]
  const accountName =
    inAccount?.account == null
      ? "Unknown account"
      : accountLabel(inAccount.account)
  const accountHolding = inAccount?.holdings.find(
    (holding) => holding.assetId === assetId
  )

  const tokens = useMemo(
    (): LedgerFilterToken[] =>
      accountId === undefined
        ? [
            {
              key: "asset",
              assetId,
              label: ticker,
              excludeLiabilities: true,
            },
          ]
        : [
            { key: "account", accountId, label: accountName },
            { key: "asset", assetId, label: ticker },
          ],
    [assetId, ticker, accountId, accountName]
  )

  const units =
    accountId === undefined ? (entry?.units ?? 0) : (accountHolding?.units ?? 0)
  const value =
    accountId === undefined
      ? entry === undefined || entry.ratelessCount > 0
        ? null
        : entry.value
      : (accountHolding?.value ?? null)
  const isBase = assetId === defaultAssetId
  const rate = value === null || units === 0 ? null : value / units

  const facts: DescriptionItem[] = [
    ...(isBase
      ? []
      : [
          {
            id: "value",
            term: `Value in ${baseCurrency}`,
            details: <Figure value={value} emptyLabel="No exchange rate" />,
          },
          ...(rate === null
            ? []
            : [
                {
                  id: "rate",
                  term: "Rate",
                  details: (
                    <Link
                      to="/portfolio/$assetId/rate"
                      params={{ assetId: String(assetId) }}
                      data-slot="fact-link"
                    >
                      1 {ticker} ={" "}
                      <Figure
                        value={rate}
                        kind="units"
                        ticker={baseCurrency}
                        decimals={4}
                      />
                      <ChevronRightIcon aria-hidden="true" />
                    </Link>
                  ),
                },
              ]),
        ]),
  ]

  const changePeriod = (next: ChartPeriod) => {
    startTransition(() => {
      setPeriod(next)
    })
  }

  if (accountId !== undefined && inAccount === undefined) {
    return (
      <EmptyState
        headline="Account not found"
        actions={[
          {
            label: "Back to accounts",
            onClick: () => {
              void navigate({ to: "/accounts" })
            },
          },
        ]}
      />
    )
  }

  const chart: CurrencyChartProps = {
    assetId,
    ticker,
    units,
    period,
    onPeriodChange: changePeriod,
  }

  return (
    <div data-slot="currency">
      <Stack gap={6}>
        <PageHeader
          back={
            accountId === undefined ? (
              <PageHeaderBackLink render={<Link to="/portfolio" />}>
                Portfolio
              </PageHeaderBackLink>
            ) : (
              <PageHeaderBackLink
                render={
                  <Link to="/accounts/$accountId" params={{ accountId }} />
                }
              >
                {accountName}
              </PageHeaderBackLink>
            )
          }
          title={
            accountId === undefined ? ticker : `${ticker} in ${accountName}`
          }
          description={
            asset.name === null || asset.name === ticker
              ? undefined
              : asset.name
          }
        />

        <PanelBoundary
          pending={
            <HeroChartSkeleton
              label={`Loading ${ticker} history`}
              period={period}
              onPeriodChange={changePeriod}
            />
          }
        >
          {accountId === undefined ? (
            <PortfolioCurrencyChart {...chart} />
          ) : (
            <AccountCurrencyChart accountId={accountId} {...chart} />
          )}
        </PanelBoundary>

        {facts.length === 0 ? null : (
          <Section title="Holding">
            <DescriptionList items={facts} />
          </Section>
        )}

        {accountId !== undefined ? null : (
          <Section title="Accounts">
            {accounts.length === 0 ? (
              <EmptyState
                headline={`No account holds ${ticker}`}
                headingLevel="none"
              />
            ) : (
              <DataTable<Holding>
                caption="Accounts"
                rows={accounts}
                rowKey={(holding) => holding.accountId}
                rowOpen={(holding) => () => {
                  void navigate({
                    to: "/accounts/$accountId",
                    params: { accountId: holding.accountId },
                  })
                }}
                columns={[
                  {
                    id: "account",
                    header: "Account",
                    rowHeader: true,
                    cell: (holding) => (
                      <Link
                        to="/accounts/$accountId"
                        params={{ accountId: holding.accountId }}
                      >
                        {holding.account === null
                          ? "Unknown account"
                          : accountLabel(holding.account)}
                      </Link>
                    ),
                  },
                  {
                    id: "type",
                    header: "Type",
                    showFrom: "stacked",
                    cell: (holding) =>
                      accountTypeTaxonomy(
                        holding.account?.accountTypeId == null
                          ? null
                          : { id: holding.account.accountTypeId }
                      )?.name ?? null,
                  },
                  {
                    id: "units",
                    header: "Balance",
                    numeric: true,
                    cell: (holding) => (
                      <Figure value={holding.units} currency={ticker} />
                    ),
                  },
                ]}
              />
            )}
          </Section>
        )}

        <RecentTransactions
          tokens={tokens}
          emptyBody={`No ${ticker} transactions yet`}
          viewAll={
            <Button
              render={
                <Link
                  to="/transactions"
                  search={
                    accountId === undefined
                      ? { asset: assetId, excludeLiabilities: true }
                      : { account: accountId, asset: assetId }
                  }
                />
              }
            >
              View transactions
            </Button>
          }
        />
      </Stack>
    </div>
  )
}
