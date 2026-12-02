import { Suspense, type ReactNode } from "react"
import { QueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, type ErrorComponentProps } from "@tanstack/react-router"

import { PageHeader } from "@/components/primitives/page-header"
import { LoadingState } from "@/components/states"

import { ErrorBoundary } from "./error-boundary"
import { ErrorStateFor } from "./error-states"
import { PageContainer } from "./page-container"

export function RoutePending({ label = "Loading" }: { label?: string }) {
  return (
    <div data-slot="route-pending">
      <LoadingState label={label} />
    </div>
  )
}

export function RouteErrorPanel({ error, reset }: ErrorComponentProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset: resetQueries }) => (
        <div data-slot="route-error">
          <ErrorStateFor
            error={error}
            onRetry={() => {
              resetQueries()
              reset()
            }}
          />
        </div>
      )}
    </QueryErrorResetBoundary>
  )
}

export function RootErrorPanel(props: ErrorComponentProps) {
  return (
    <PageContainer>
      <RouteErrorPanel {...props} />
    </PageContainer>
  )
}

export function RootPending() {
  return (
    <PageContainer>
      <RoutePending />
    </PageContainer>
  )
}

export function RouteNotFound() {
  return (
    <PageContainer>
      <PageHeader title="Page not found" />
      <Link to="/">Back to Home</Link>
    </PageContainer>
  )
}

export function PanelBoundary({
  children,
  pending,
  error: errorFallback,
  resetKey,
}: {
  children: ReactNode
  pending?: ReactNode
  error?: (error: unknown, retry: () => void) => ReactNode
  resetKey?: unknown
}) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          resetKey={resetKey}
          fallback={
            errorFallback ??
            ((error, retry) => <ErrorStateFor error={error} onRetry={retry} />)
          }
        >
          <Suspense fallback={pending ?? <LoadingState />}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
