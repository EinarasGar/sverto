import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { CHART_PERIODS, DEFAULT_CHART_PERIOD } from "@/components/chart"
import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import {
  accountConnectorsQueryOptions,
  accountsQueryOptions,
} from "@/features/accounts/api"
import { DashboardScreen } from "@/features/dashboard"
import {
  accountPortfolioHistoryQueryOptions,
  holdingsQueryOptions,
  portfolioHistoryQueryOptions,
} from "@/features/portfolio/api"
import { propertiesQueryOptions } from "@/features/properties/api"
import {
  combinedLedgerInfiniteQueryOptions,
  LEDGER_PAGE_SIZE,
} from "@/features/transactions/api"
import { quickUploadsQueryOptions } from "@/features/transactions/pending/api"
import { warm } from "@/lib/query"

import { optionalEnum } from "../../-search"
import { warmScope } from "../../-warm"

const dashboardSearchSchema = z.object({
  period: optionalEnum(CHART_PERIODS),
})

export const Route = createFileRoute("/_auth/_shell/")({
  validateSearch: dashboardSearchSchema,
  loaderDeps: ({ search }) => ({
    period: search.period ?? DEFAULT_CHART_PERIOD,
  }),
  loader: async ({ context, deps }) => {
    const scope = await warmScope(context)
    if (scope === null) return
    const { queryClient, userId, defaultAssetId } = scope
    warm([
      queryClient.ensureQueryData(
        portfolioHistoryQueryOptions({
          userId,
          defaultAssetId,
          range: deps.period,
        })
      ),
      queryClient.ensureQueryData(
        holdingsQueryOptions({ userId, defaultAssetId })
      ),
      queryClient.ensureQueryData(accountsQueryOptions(userId)).then((view) =>
        Promise.all(
          view.accounts.map((account) =>
            queryClient.ensureQueryData(
              accountPortfolioHistoryQueryOptions({
                userId,
                accountId: account.accountId,
                defaultAssetId,
                range: deps.period,
              })
            )
          )
        )
      ),
      queryClient.ensureQueryData(accountConnectorsQueryOptions(userId)),
      queryClient.ensureQueryData(propertiesQueryOptions(userId)),
      queryClient.ensureInfiniteQueryData(
        combinedLedgerInfiniteQueryOptions({
          userId,
          query: undefined,
          limit: LEDGER_PAGE_SIZE,
        })
      ),
      queryClient.ensureQueryData(quickUploadsQueryOptions(userId)),
    ])
  },
  component: DashboardScreen,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
