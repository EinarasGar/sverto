import { createFileRoute, notFound } from "@tanstack/react-router"
import { z } from "zod"

import { CHART_PERIODS } from "@/components/chart"
import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { assetQueryOptions } from "@/features/assets/api"
import { RateScreen } from "@/features/portfolio"
import { warm } from "@/lib/query"

import { optionalEnum } from "../../-search"
import { warmScope } from "../../-warm"

const rateSearchSchema = z.object({
  period: optionalEnum(CHART_PERIODS),
  currency: z.coerce.number().int().optional().catch(undefined),
})

function RateRoute() {
  const { assetId } = Route.useParams()
  return <RateScreen assetId={Number(assetId)} />
}

export const Route = createFileRoute("/_auth/_shell/portfolio/$assetId_/rate")({
  validateSearch: rateSearchSchema,
  loader: async ({ context, params }) => {
    const assetId = Number(params.assetId)
    if (!Number.isInteger(assetId)) throw notFound()
    const scope = await warmScope(context)
    if (scope === null) return
    warm([scope.queryClient.ensureQueryData(assetQueryOptions(assetId))])
  },
  component: RateRoute,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
