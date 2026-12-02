import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { useUserId } from "@/auth"
import {
  foldHoldings,
  useHoldingsSuspense,
  usePortfolioOverviewSuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import { propertiesQueryOptions } from "@/features/properties/api"

import { summariseHoldings } from "./holdings"

export function useHoldingsSummary(hiddenAccountIds: readonly string[]) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const holdings = useHoldingsSuspense({ userId, defaultAssetId })
  const overview = usePortfolioOverviewSuspense({ userId, defaultAssetId })
  const { data: properties } = useQuery(propertiesQueryOptions(userId))

  const summary = useMemo(
    () =>
      summariseHoldings(
        foldHoldings(holdings, properties),
        overview,
        new Set(hiddenAccountIds)
      ),
    [holdings, properties, overview, hiddenAccountIds]
  )
  return { holdings, overview, summary }
}
