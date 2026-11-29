import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { CHART_PERIODS, DEFAULT_CHART_PERIOD } from "@/components/chart"
import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { HOLDINGS_SORTS, PortfolioScreen } from "@/features/portfolio"
import {
  holdingsQueryOptions,
  portfolioHistoryQueryOptions,
  portfolioOverviewQueryOptions,
} from "@/features/portfolio/api"
import { propertiesQueryOptions } from "@/features/properties/api"
import { warm } from "@/lib/query"

import { optionalEnum } from "../../-search"
import { warmScope } from "../../-warm"

const portfolioSearchSchema = z.object({
  period: optionalEnum(CHART_PERIODS),
  sort: optionalEnum(HOLDINGS_SORTS),
  // The router parses a hand-typed `?expand=45` as a number.
  expand: z
    .union([z.string(), z.number().transform(String)])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute("/_auth/_shell/portfolio/")({
  validateSearch: portfolioSearchSchema,
  loaderDeps: ({ search }) => ({
    period: search.period ?? DEFAULT_CHART_PERIOD,
  }),
  loader: async ({ context, deps }) => {
    const scope = await warmScope(context)
    if (scope === null) return
    const { queryClient, userId, defaultAssetId } = scope
    warm([
      queryClient.ensureQueryData(
        holdingsQueryOptions({ userId, defaultAssetId })
      ),
      queryClient.ensureQueryData(
        portfolioOverviewQueryOptions({ userId, defaultAssetId })
      ),
      queryClient.ensureQueryData(propertiesQueryOptions(userId)),
      queryClient.ensureQueryData(
        portfolioHistoryQueryOptions({
          userId,
          defaultAssetId,
          range: deps.period,
        })
      ),
    ])
  },
  component: PortfolioScreen,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
