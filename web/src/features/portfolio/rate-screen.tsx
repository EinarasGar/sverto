import { startTransition, useMemo } from "react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { useBaseCurrency } from "@/auth"
import {
  HeroChart,
  HeroChartSkeleton,
  type ChartPeriod,
} from "@/components/chart"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import {
  usePeriodSearch,
  useSearchState,
} from "@/components/layout/search-state"
import { PageHeader, PageHeaderBackLink, Stack } from "@/components/primitives"
import { EmptyState } from "@/components/states"
import {
  assetConvertedRatesQueryOptions,
  assetQueryOptions,
} from "@/features/assets/api"
import { useRequiredBaseAssetId } from "@/features/portfolio/api"
import type { AssetRef } from "@/lib/domain/refs"
import { assetLabel, CURRENCY_ASSET_TYPE_ID } from "@/lib/domain/refs"

import { readCurrencyId, writeCurrencyId } from "./asset-series"
import { currencyChoices, CurrencySelect } from "./currency-select"

function RateChart({
  assetId,
  ticker,
  quote,
  period,
  onPeriodChange,
}: {
  assetId: number
  ticker: string
  quote: AssetRef
  period: ChartPeriod
  onPeriodChange: (next: ChartPeriod) => void
}) {
  const { data: rates } = useSuspenseQuery(
    assetConvertedRatesQueryOptions(assetId, quote.assetId, period)
  )
  const points = useMemo(
    () => rates.map((point) => ({ date: point.date, value: point.rate })),
    [rates]
  )

  return (
    <HeroChart
      data={points}
      kind="rate"
      decimals={4}
      label={`1 ${ticker} in ${assetLabel(quote)}`}
      size="tall"
      period={period}
      onPeriodChange={onPeriodChange}
      emptyLabel="No history in this period"
    />
  )
}

// One currency's exchange rate against any of its pairs.
export function RateScreen({ assetId }: { assetId: number }) {
  const baseAssetId = useRequiredBaseAssetId()
  const baseCurrency = useBaseCurrency()
  const { data: asset } = useSuspenseQuery(assetQueryOptions(assetId))
  const baseDetail = useQuery(assetQueryOptions(baseAssetId))
  const [period, setPeriod] = usePeriodSearch()
  const [quoteId, setQuoteId] = useSearchState(
    "currency",
    readCurrencyId,
    writeCurrencyId
  )

  const quotes = useMemo(
    () =>
      currencyChoices(
        {
          assetId: baseAssetId,
          ticker: baseCurrency,
          name: baseDetail.data?.name ?? null,
          assetTypeId: CURRENCY_ASSET_TYPE_ID,
        },
        asset.baseAsset,
        asset.pairs
      ).filter((quote) => quote.assetId !== assetId),
    [baseAssetId, baseCurrency, baseDetail.data, asset, assetId]
  )
  const quote = quotes.find((option) => option.assetId === quoteId) ?? quotes[0]

  const changePeriod = (next: ChartPeriod) => {
    startTransition(() => {
      setPeriod(next)
    })
  }

  return (
    <div data-slot="currency">
      <Stack gap={6}>
        <PageHeader
          back={
            <PageHeaderBackLink
              render={
                <Link
                  to="/portfolio/$assetId"
                  params={{ assetId: String(assetId) }}
                />
              }
            >
              {asset.ticker}
            </PageHeaderBackLink>
          }
          title={`${asset.ticker} exchange rate`}
          description={asset.name === asset.ticker ? undefined : asset.name}
          actions={
            quote === undefined || quotes.length < 2 ? undefined : (
              <CurrencySelect
                choices={quotes}
                value={quote}
                onValueChange={(next) => {
                  startTransition(() => {
                    setQuoteId(next === quotes[0]?.assetId ? null : next)
                  })
                }}
              />
            )
          }
        />

        {quote === undefined ? (
          <EmptyState headline={`No exchange rate for ${asset.ticker}`} />
        ) : (
          <PanelBoundary
            pending={
              <HeroChartSkeleton
                label="Loading exchange rate"
                period={period}
                onPeriodChange={changePeriod}
              />
            }
          >
            <RateChart
              assetId={assetId}
              ticker={asset.ticker}
              quote={quote}
              period={period}
              onPeriodChange={changePeriod}
            />
          </PanelBoundary>
        )}
      </Stack>
    </div>
  )
}
