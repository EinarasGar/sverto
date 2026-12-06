import { startTransition, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useBaseCurrency, useUserId } from "@/auth"
import type { ChartPeriod } from "@/components/chart"
import { Figure, FigureBaseCurrencyProvider } from "@/components/figure"
import {
  readFlag,
  usePeriodSearch,
  useSearchState,
  writeFlag,
} from "@/components/layout/search-state"
import {
  DescriptionList,
  PageHeader,
  PageHeaderBackLink,
  Section,
  Stack,
  type DescriptionItem,
} from "@/components/primitives"
import { EmptyState, LoadingState } from "@/components/states"
import { CustomAssetPanel } from "@/features/assets"
import {
  assetQueryOptions,
  assetTypesQueryOptions,
  useCustomAssetRef,
} from "@/features/assets/api"
import { RecentTransactions } from "@/features/dashboard"
import type {
  AssetHolding,
  PortfolioOverviewView,
} from "@/features/portfolio/api"
import {
  assetHoldingOf,
  useAccountPortfolioOverviewSuspense,
  useAssetOverviewSuspense,
  useHoldingsSuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import type { LedgerFilterToken } from "@/features/transactions/api"
import type { AssetRef } from "@/lib/domain/refs"
import {
  accountLabel,
  assetLabel,
  CURRENCY_ASSET_TYPE_ID,
  isCurrencyAsset,
} from "@/lib/domain/refs"
import { normalizeError } from "@/lib/errors"

import { AssetHero } from "./asset-hero"
import { readCurrencyId, writeCurrencyId } from "./asset-series"
import { currencyChoices, CurrencySelect } from "./currency-select"
import { CurrencyScreen } from "./currency-screen"
import { buildLotRows } from "./lots"
import { LotsTable } from "./lots-table"

export function AssetScreen({
  assetId,
  accountId,
}: {
  assetId: number
  accountId?: string | undefined
}) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const holdings = useHoldingsSuspense({
    userId,
    defaultAssetId,
    includeZeroBalances: accountId !== undefined,
  })
  const held = holdings.lookups.assetsById[assetId]
  if (held !== undefined && isCurrencyAsset(held)) {
    return (
      <CurrencyScreen asset={held} holdings={holdings} accountId={accountId} />
    )
  }
  const inAccount =
    accountId === undefined ? undefined : holdings.byAccountId[accountId]
  if (accountId !== undefined && inAccount === undefined) {
    return <AccountMissing />
  }
  const position = { assetId, heldAsset: held ?? null }
  if (accountId === undefined) {
    return (
      <PortfolioPosition
        {...position}
        heldUnits={holdings.byAssetId[assetId]?.units ?? 0}
      />
    )
  }
  return (
    <AccountPosition
      {...position}
      heldUnits={
        inAccount?.holdings.find((holding) => holding.assetId === assetId)
          ?.units ?? 0
      }
      account={{
        accountId,
        name:
          inAccount?.account == null
            ? "Unknown account"
            : accountLabel(inAccount.account),
      }}
    />
  )
}

function AccountMissing() {
  const navigate = useNavigate()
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

interface AccountScope {
  accountId: string
  name: string
}

// The asset overview leaves out an asset with no rate to the chosen currency, so its lots,
// cost and gains are unknown; the holdings call still reports the units.
function unpricedFacts(
  units: number,
  asset: AssetRef | null
): DescriptionItem[] {
  return [
    {
      id: "value",
      term: "Value",
      details: <Figure value={null} emptyLabel="No exchange rate" />,
    },
    {
      id: "units",
      term: "Units",
      details: (
        <Figure value={units} kind="units" ticker={asset?.ticker ?? null} />
      ),
    },
  ]
}

function positionFacts(
  holding: AssetHolding,
  asset: AssetRef | null
): DescriptionItem[] {
  return [
    {
      id: "value",
      term: "Value",
      details: <Figure value={holding.marketValue} />,
    },
    {
      id: "units",
      term: "Units",
      details: (
        <Figure
          value={holding.unitsRemaining}
          kind="units"
          ticker={asset?.ticker ?? null}
        />
      ),
    },
    {
      id: "average-cost",
      term: "Average cost",
      details: <Figure value={holding.averageUnitCost} />,
    },
    {
      id: "cost-basis",
      term: "Cost basis",
      details: <Figure value={holding.totalCostBasis} />,
    },
    {
      id: "unrealised",
      term: "Unrealised gain",
      details: <Figure value={holding.unrealisedGains} intent="gainLoss" />,
    },
    {
      id: "realised",
      term: "Realised gain",
      details: <Figure value={holding.realisedGains} intent="gainLoss" />,
    },
    {
      id: "total-gain",
      term: "Total gain",
      details: <Figure value={holding.totalGains} intent="gainLoss" />,
    },
    {
      id: "return",
      term: "Return",
      details: (
        <Figure
          value={holding.returnRatio}
          kind="percent"
          scale="ratio"
          intent="gainLoss"
        />
      ),
    },
    {
      id: "dividends",
      term: "Dividends",
      details: <Figure value={holding.cashDividends} />,
    },
    { id: "fees", term: "Fees", details: <Figure value={holding.totalFees} /> },
  ]
}

function AssetTransactions({
  assetId,
  label,
  account,
}: {
  assetId: number
  label: string
  account: AccountScope | null
}) {
  const tokens = useMemo(
    (): LedgerFilterToken[] => [
      ...(account === null
        ? []
        : [
            {
              key: "account" as const,
              accountId: account.accountId,
              label: account.name,
            },
          ]),
      { key: "asset", assetId, label },
    ],
    [assetId, label, account]
  )
  return (
    <RecentTransactions
      tokens={tokens}
      emptyBody={`No ${label} transactions yet`}
      viewAll={
        <Button
          render={
            <Link
              to="/transactions"
              search={
                account === null
                  ? { asset: assetId }
                  : { account: account.accountId, asset: assetId }
              }
            />
          }
        >
          View transactions
        </Button>
      }
    />
  )
}

function usePositionCurrency(assetId: number) {
  const baseAssetId = useRequiredBaseAssetId()
  const baseCurrency = useBaseCurrency()
  const catalogue = useQuery(assetQueryOptions(assetId))
  const baseDetail = useQuery(assetQueryOptions(baseAssetId))
  const [currencyId, setCurrencyId] = useSearchState(
    "currency",
    readCurrencyId,
    writeCurrencyId
  )
  const currencies = useMemo(
    () =>
      currencyChoices(
        {
          assetId: baseAssetId,
          ticker: baseCurrency,
          name: baseDetail.data?.name ?? null,
          assetTypeId: CURRENCY_ASSET_TYPE_ID,
        },
        catalogue.data?.baseAsset ?? null,
        catalogue.data?.pairs ?? []
      ),
    [baseAssetId, baseCurrency, baseDetail.data, catalogue.data]
  )
  const currency =
    currencies.find((option) => option.assetId === currencyId) ?? currencies[0]!
  return {
    currencies,
    currency,
    setCurrency: (next: number) => {
      startTransition(() => {
        setCurrencyId(next === baseAssetId ? null : next)
      })
    },
  }
}

interface PositionProps {
  assetId: number
  heldAsset: AssetRef | null
  heldUnits: number
}

function PortfolioPosition(props: PositionProps) {
  const picked = usePositionCurrency(props.assetId)
  const overview = useAssetOverviewSuspense({
    userId: useUserId(),
    assetId: props.assetId,
    defaultAssetId: picked.currency.assetId,
  })
  return (
    <PositionScreen
      {...props}
      {...picked}
      account={null}
      overview={overview}
      holding={assetHoldingOf(overview)}
    />
  )
}

// Opened from an account: the page shows that account's holding of the asset only.
function AccountPosition({
  account,
  ...props
}: PositionProps & { account: AccountScope }) {
  const picked = usePositionCurrency(props.assetId)
  const overview = useAccountPortfolioOverviewSuspense({
    userId: useUserId(),
    accountId: account.accountId,
    defaultAssetId: picked.currency.assetId,
  })
  return (
    <PositionScreen
      {...props}
      {...picked}
      account={account}
      overview={overview}
      holding={overview.assetsById[props.assetId] ?? null}
    />
  )
}

function PositionScreen({
  assetId,
  heldAsset,
  heldUnits,
  account,
  currencies,
  currency,
  setCurrency,
  overview,
  holding,
}: PositionProps & {
  account: AccountScope | null
  currencies: readonly AssetRef[]
  currency: AssetRef
  setCurrency: (next: number) => void
  overview: PortfolioOverviewView
  holding: AssetHolding | null
}) {
  const userId = useUserId()
  const catalogue = useQuery(assetQueryOptions(assetId))
  const customAsset = useCustomAssetRef(userId, assetId)
  const { data: assetTypes } = useQuery(assetTypesQueryOptions())
  const navigate = useNavigate()

  const [period, setPeriod] = usePeriodSearch()
  const [allLots, setAllLots] = useSearchState("rows", readFlag, writeFlag)

  const known = overview.lookups.assetsById[assetId] ?? heldAsset ?? customAsset

  const lotRows = useMemo(
    () => (holding === null ? [] : buildLotRows(holding, overview)),
    [holding, overview]
  )

  if (known === null && catalogue.isPending) {
    return <LoadingState label="Loading asset" />
  }
  if (
    known === null &&
    catalogue.isError &&
    normalizeError(catalogue.error).kind === "notFound"
  ) {
    return (
      <EmptyState
        headline="Asset not found"
        actions={[
          {
            label: "Back to portfolio",
            onClick: () => {
              void navigate({ to: "/portfolio" })
            },
          },
        ]}
      />
    )
  }

  const asset =
    known ??
    (catalogue.data === undefined
      ? null
      : {
          assetId,
          ticker: catalogue.data.ticker,
          name: catalogue.data.name,
          assetTypeId: catalogue.data.assetType.id,
        })
  const title = asset === null ? `Asset ${String(assetId)}` : assetLabel(asset)
  const typeName =
    assetTypes?.find((type) => type.id === asset?.assetTypeId)?.name ?? null
  const name = asset?.name ?? null
  const subtitle = [
    name === title ? null : name,
    catalogue.data?.exchange ?? null,
    typeName,
  ]
    .filter((part) => part !== null)
    .join(" · ")

  const changePeriod = (next: ChartPeriod) => {
    startTransition(() => {
      setPeriod(next)
    })
  }

  return (
    <div data-slot="asset">
      <Stack gap={6}>
        <PageHeader
          back={
            account === null ? (
              <PageHeaderBackLink render={<Link to="/portfolio" />}>
                Portfolio
              </PageHeaderBackLink>
            ) : (
              <PageHeaderBackLink
                render={
                  <Link
                    to="/accounts/$accountId"
                    params={{ accountId: account.accountId }}
                  />
                }
              >
                {account.name}
              </PageHeaderBackLink>
            )
          }
          title={account === null ? title : `${title} in ${account.name}`}
          description={subtitle}
          actions={
            currencies.length < 2 ? undefined : (
              <CurrencySelect
                choices={currencies}
                value={currency}
                onValueChange={setCurrency}
              />
            )
          }
        />

        {holding === null || holding.lots.length === 0 ? (
          <>
            {customAsset === null ? null : (
              <CustomAssetPanel assetId={assetId} withChart />
            )}
            {heldUnits === 0 ? (
              <EmptyState
                headline={
                  account === null
                    ? `You do not hold ${title}`
                    : `${account.name} does not hold ${title}`
                }
              />
            ) : (
              <Section title="Holding">
                <DescriptionList items={unpricedFacts(heldUnits, asset)} />
              </Section>
            )}
          </>
        ) : (
          <>
            <FigureBaseCurrencyProvider currency={assetLabel(currency)}>
              <div data-slot="asset-summary">
                <div data-slot="asset-chart">
                  <AssetHero
                    assetId={assetId}
                    accountId={account?.accountId}
                    currency={currency}
                    holding={holding}
                    period={period}
                    onPeriodChange={changePeriod}
                  />
                </div>
                <Section title="Holding">
                  <DescriptionList items={positionFacts(holding, asset)} />
                </Section>
              </div>
              <LotsTable
                rows={lotRows}
                showAccount={account === null}
                showAll={allLots}
                onShowAll={() => {
                  setAllLots(true)
                }}
              />
            </FigureBaseCurrencyProvider>
            {customAsset === null ? null : (
              <CustomAssetPanel assetId={assetId} withChart={false} />
            )}
          </>
        )}
        <AssetTransactions assetId={assetId} label={title} account={account} />
      </Stack>
    </div>
  )
}
