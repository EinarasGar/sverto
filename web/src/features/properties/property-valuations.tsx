import { Suspense, useMemo, useState } from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { PageHeader, PageHeaderBackLink, Stack } from "@/components/primitives"
import { EmptyState, LoadingState } from "@/components/states"
import { AccountsNotFound } from "@/features/accounts/accounts-not-found"
import { toValuations, ValuationDialog, ValuationLog } from "@/features/assets"
import type { Valuation } from "@/features/assets/api"
import { userAssetPairRatesQueryOptions } from "@/features/assets/api"

import type { Property } from "./api"
import { usePropertiesSuspense } from "./api"
import { usePropertyCurrency } from "./use-property-currency"

// The page is only this list, so it shows a few years of valuations before folding.
const ROWS_DRAWN = 25

function ValuationsScreen({ property }: { property: Property }) {
  const userId = useUserId()
  const currency = usePropertyCurrency(property)
  const rates = useSuspenseQuery(
    userAssetPairRatesQueryOptions(
      userId,
      property.assetId,
      property.currencyAssetId,
      "all"
    )
  ).data
  const valuations = useMemo(() => toValuations(rates), [rates])
  // `null` adds a valuation; `undefined` is no dialog.
  const [dialog, setDialog] = useState<Valuation | null | undefined>(undefined)
  const openAdd = () => {
    setDialog(null)
  }

  return (
    <Stack gap={6}>
      <PageHeader
        back={
          <PageHeaderBackLink
            render={
              <Link
                to="/properties/$propertyId"
                params={{ propertyId: property.propertyId }}
                activeOptions={{ exact: true }}
              />
            }
          >
            {property.name}
          </PageHeaderBackLink>
        }
        title="Valuations"
        actions={
          <Button
            data-variant="solid"
            disabled={currency === null}
            onClick={openAdd}
          >
            Add valuation
          </Button>
        }
      />

      {valuations.length === 0 || currency === null ? (
        <EmptyState
          headline="No valuations yet"
          actions={[
            { label: "Add valuation", kind: "primary", onClick: openAdd },
          ]}
        />
      ) : (
        <ValuationLog
          valuations={valuations}
          currency={currency}
          valueHeader="Value"
          initialRows={ROWS_DRAWN}
          onOpen={setDialog}
        />
      )}

      {currency !== null && dialog !== undefined ? (
        <ValuationDialog
          assetId={property.assetId}
          referenceId={property.currencyAssetId}
          currency={currency}
          noun="Value"
          valuation={dialog}
          onOpenChange={(open) => {
            if (!open) setDialog(undefined)
          }}
        />
      ) : null}
    </Stack>
  )
}

function ValuationsLookup({ propertyId }: { propertyId: string }) {
  const property = usePropertiesSuspense(useUserId()).byId.get(propertyId)
  if (property === undefined) return <AccountsNotFound thing="Property" />
  return <ValuationsScreen key={property.propertyId} property={property} />
}

export function PropertyValuations({ propertyId }: { propertyId: string }) {
  return (
    <Suspense fallback={<LoadingState label="Loading valuations" />}>
      <ValuationsLookup propertyId={propertyId} />
    </Suspense>
  )
}
