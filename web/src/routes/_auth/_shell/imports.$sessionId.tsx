import {
  createFileRoute,
  useNavigate,
  type ErrorComponentProps,
} from "@tanstack/react-router"

import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { EmptyState } from "@/components/states"
import { ImportSessionDetail } from "@/features/imports"
import { accountsQueryOptions } from "@/features/accounts/api"
import { importSessionQueryOptions } from "@/features/imports/api"
import { normalizeError } from "@/lib/errors"
import { warm } from "@/lib/query"

import { warmScope } from "../../-warm"

function ImportSessionRoute() {
  const { sessionId } = Route.useParams()
  return <ImportSessionDetail sessionId={sessionId} />
}

function ImportSessionPending() {
  return <RoutePending label="Loading import" />
}

// An unknown id is a 404 and a malformed one a 400; retrying either cannot help.
function ImportSessionError(props: ErrorComponentProps) {
  const navigate = useNavigate()
  const { kind } = normalizeError(props.error)
  if (kind !== "notFound" && kind !== "validation") {
    return <RouteErrorPanel {...props} />
  }
  return (
    <EmptyState
      headline="Import not found"
      actions={[
        {
          label: "Back to imports",
          onClick: () => {
            void navigate({ to: "/imports" })
          },
        },
      ]}
    />
  )
}

export const Route = createFileRoute("/_auth/_shell/imports/$sessionId")({
  loader: async ({ context, params }) => {
    const scope = await warmScope(context)
    if (scope === null) return
    const { queryClient, userId } = scope
    warm([
      queryClient.ensureQueryData(
        importSessionQueryOptions({ userId, sessionId: params.sessionId })
      ),
      queryClient.ensureQueryData(accountsQueryOptions(userId)),
    ])
  },
  component: ImportSessionRoute,
  errorComponent: ImportSessionError,
  pendingComponent: ImportSessionPending,
})
