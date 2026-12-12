import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { CHART_PERIODS, DEFAULT_CHART_PERIOD } from "@/components/chart"
import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { accountsQueryOptions } from "@/features/accounts/api"
import {
  buildFilterGroups,
  excludedAccountIds,
  HOLDINGS_SORTS,
  PortfolioScreen,
  readHiddenAccounts,
} from "@/features/portfolio"
import {
  foldHoldings,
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
    const hidden = readHiddenAccounts(userId)
    const holdings = queryClient.ensureQueryData(
      holdingsQueryOptions({ userId, defaultAssetId })
    )
    const properties = queryClient.ensureQueryData(
      propertiesQueryOptions(userId)
    )
    const accounts = queryClient.ensureQueryData(accountsQueryOptions(userId))
    const history = (excludeAccountIds: readonly string[]) =>
      queryClient.ensureQueryData(
        portfolioHistoryQueryOptions({
          userId,
          defaultAssetId,
          range: deps.period,
          excludeAccountIds,
        })
      )
    warm([
      holdings,
      queryClient.ensureQueryData(
        portfolioOverviewQueryOptions({ userId, defaultAssetId })
      ),
      properties,
      accounts,
      hidden.length === 0
        ? history([])
        : Promise.all([holdings, properties, accounts]).then(
            ([view, propertiesView, accountsView]) =>
              history(
                excludedAccountIds(
                  buildFilterGroups(
                    view,
                    foldHoldings(view, propertiesView),
                    new Set(hidden),
                    accountsView,
                    propertiesView
                  )
                )
              )
          ),
    ])
  },
  component: PortfolioScreen,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
