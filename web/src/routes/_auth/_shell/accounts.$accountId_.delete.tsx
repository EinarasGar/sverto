import { createFileRoute } from "@tanstack/react-router"

import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { AccountDeletePage } from "@/features/accounts"
import { accountsQueryOptions } from "@/features/accounts/api"
import { propertiesQueryOptions } from "@/features/properties/api"
import { warm } from "@/lib/query"

import { warmScope } from "../../-warm"

function AccountDeleteRoute() {
  const { accountId } = Route.useParams()
  return <AccountDeletePage accountId={accountId} />
}

export const Route = createFileRoute(
  "/_auth/_shell/accounts/$accountId_/delete"
)({
  loader: async ({ context }) => {
    const scope = await warmScope(context)
    if (scope === null) return
    const { queryClient, userId } = scope
    warm([
      queryClient.ensureQueryData(accountsQueryOptions(userId)),
      queryClient.ensureQueryData(propertiesQueryOptions(userId)),
    ])
  },
  component: AccountDeleteRoute,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
