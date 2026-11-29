import { Suspense, useMemo, useState } from "react"
import { useSuspenseQueries, useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useBaseCurrency, useUserId } from "@/auth"
import { Figure } from "@/components/figure"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import {
  PageHeader,
  PageHeaderBackLink,
  Stack,
  Stat,
  StatList,
} from "@/components/primitives"
import { LoadingState } from "@/components/states"
import { AccountRecentTransactions } from "@/features/accounts/account-recent"
import { AccountsNotFound } from "@/features/accounts/accounts-not-found"
import {
  useAccountBalancesSuspense,
  useAccountsSuspense,
} from "@/features/accounts/api"
import { ValuationDialog } from "@/features/assets"
import type { RatePoint } from "@/features/assets/api"
import {
  userAssetConvertedRatesQueryOptions,
  userAssetPairRatesQueryOptions,
} from "@/features/assets/api"
import {
  useHoldingsSuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"

import type { Property } from "./api"
import { usePropertiesSuspense } from "./api"
import { EditPropertySheet } from "./edit-property-sheet"
import { propertyFigures } from "./figures"
import { LinkLoanDialog } from "./link-loan-dialog"
import { loanName } from "./loans"
import { PropertyLoans } from "./property-loans"
import { propertyTrend } from "./property-trend"
import { PropertyValueChart } from "./property-value-chart"
import { usePropertyCurrency } from "./use-property-currency"

type PropertyDialog = "value" | "edit" | "link"

const LOADING = <LoadingState label="Loading property" />

interface PropertyBodyProps {
  property: Property
  onLinkLoan: () => void
}

const NO_RATE = "No exchange rate"

function PropertyOverview({
  property,
  onLinkLoan,
  valuations,
  noRate,
}: PropertyBodyProps & {
  valuations: readonly RatePoint[]
  noRate: boolean
}) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const baseCurrency = useBaseCurrency()
  const accounts = useAccountsSuspense(userId)
  const wholeHoldings = useHoldingsSuspense({
    userId,
    defaultAssetId,
    applyOwnershipShare: false,
  })
  const balances = useAccountBalancesSuspense({ userId, defaultAssetId })
  const figures = propertyFigures(property, accounts, wholeHoldings)
  const [now] = useState(() => Date.now())
  const trend = useMemo(
    () => propertyTrend(valuations, figures.value, baseCurrency, now),
    [valuations, figures.value, baseCurrency, now]
  )
  const shareRow = balances.accounts.find(
    (row) => row.accountId === property.accountId
  )
  const hasLoans = figures.loans.length > 0
  // Each linked loan counts at its own account's share, so with a different one the
  // figure is no longer that percentage of the equity.
  const sharesDiffer = figures.loans.some(
    (loan) =>
      loan.account !== null &&
      loan.account.ownershipShare !== property.ownershipShare
  )
  const valueEmpty = noRate ? { emptyLabel: NO_RATE } : {}

  return (
    <Stack gap={6}>
      <PropertyValueChart
        trend={trend}
        value={figures.value}
        noRate={noRate}
        summary={
          hasLoans || property.isJoint ? (
            <StatList>
              {hasLoans ? (
                <>
                  <Stat label="Loan balance">
                    <Figure value={figures.loanBalance} emptyLabel={NO_RATE} />
                  </Stat>
                  <Stat label="Equity">
                    <Figure value={figures.equity} {...valueEmpty} />
                  </Stat>
                  <Stat label="Loan to value">
                    <Figure
                      value={figures.loanToValue}
                      kind="percent"
                      scale="ratio"
                      {...valueEmpty}
                    />
                  </Stat>
                </>
              ) : null}
              {property.isJoint ? (
                <Stat
                  label="Your share"
                  {...(sharesDiffer
                    ? {}
                    : {
                        detail: (
                          <Figure
                            value={property.ownershipSharePercent}
                            kind="percent"
                            scale="percent"
                            decimals={0}
                          />
                        ),
                      })}
                >
                  <Figure
                    value={
                      figures.equity === null || shareRow === undefined
                        ? null
                        : shareRow.value
                    }
                    {...valueEmpty}
                  />
                </Stat>
              ) : null}
            </StatList>
          ) : null
        }
      />

      <PropertyLoans
        property={property}
        loans={figures.loans}
        onLinkLoan={onLinkLoan}
      />

      {figures.loans.map((loan) => (
        <AccountRecentTransactions
          key={loan.accountId}
          title={`${loanName(loan)}: recent transactions`}
          accountId={loan.accountId}
          accountName={loanName(loan)}
        />
      ))}
    </Stack>
  )
}

function OwnCurrencyOverview(props: PropertyBodyProps) {
  const userId = useUserId()
  const { property } = props
  const valuations = useSuspenseQuery(
    userAssetPairRatesQueryOptions(
      userId,
      property.assetId,
      property.currencyAssetId,
      "all"
    )
  ).data
  return <PropertyOverview {...props} valuations={valuations} noRate={false} />
}

function BaseCurrencyOverview(props: PropertyBodyProps) {
  const userId = useUserId()
  const baseAssetId = useRequiredBaseAssetId()
  const { property } = props
  const [converted, own] = useSuspenseQueries({
    queries: [
      userAssetConvertedRatesQueryOptions(
        userId,
        property.assetId,
        baseAssetId,
        "all"
      ),
      userAssetPairRatesQueryOptions(
        userId,
        property.assetId,
        property.currencyAssetId,
        "all"
      ),
    ],
  })
  return (
    <PropertyOverview
      {...props}
      valuations={converted.data}
      noRate={own.data.length > 0 && converted.data.length === 0}
    />
  )
}

function PropertyBody(props: PropertyBodyProps) {
  const baseAssetId = useRequiredBaseAssetId()
  return props.property.currencyAssetId === baseAssetId ? (
    <OwnCurrencyOverview {...props} />
  ) : (
    <BaseCurrencyOverview {...props} />
  )
}

function PropertyScreen({ property }: { property: Property }) {
  const currency = usePropertyCurrency(property)
  const [dialog, setDialog] = useState<PropertyDialog | null>(null)

  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null)
  }

  return (
    <Stack gap={6}>
      <PageHeader
        back={
          <PageHeaderBackLink render={<Link to="/accounts" />}>
            Accounts
          </PageHeaderBackLink>
        }
        title={property.name}
        actions={
          <>
            <Button
              onClick={() => {
                setDialog("edit")
              }}
            >
              Edit property
            </Button>
            <Button
              render={
                <Link
                  to="/properties/$propertyId/valuations"
                  params={{ propertyId: property.propertyId }}
                />
              }
            >
              Valuations
            </Button>
            <Button
              data-variant="solid"
              disabled={currency === null}
              onClick={() => {
                setDialog("value")
              }}
            >
              Add valuation
            </Button>
          </>
        }
      />
      <PanelBoundary pending={LOADING}>
        <PropertyBody
          property={property}
          onLinkLoan={() => {
            setDialog("link")
          }}
        />
      </PanelBoundary>

      {dialog === "value" && currency !== null ? (
        <ValuationDialog
          assetId={property.assetId}
          referenceId={property.currencyAssetId}
          currency={currency}
          noun="Value"
          onOpenChange={closeDialog}
        />
      ) : null}
      <EditPropertySheet
        property={property}
        open={dialog === "edit"}
        onOpenChange={closeDialog}
      />
      {dialog === "link" ? (
        <LinkLoanDialog property={property} onOpenChange={closeDialog} />
      ) : null}
    </Stack>
  )
}

function PropertyLookup({ propertyId }: { propertyId: string }) {
  const property = usePropertiesSuspense(useUserId()).byId.get(propertyId)
  if (property === undefined) return <AccountsNotFound thing="Property" />
  return <PropertyScreen key={property.propertyId} property={property} />
}

export function PropertyDetail({ propertyId }: { propertyId: string }) {
  return (
    <Suspense fallback={LOADING}>
      <PropertyLookup propertyId={propertyId} />
    </Suspense>
  )
}
