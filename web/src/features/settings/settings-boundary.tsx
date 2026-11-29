import { Suspense, type ReactNode } from "react"
import { QueryErrorResetBoundary } from "@tanstack/react-query"

import { ErrorBoundary } from "@/components/layout/error-boundary"
import {
  ErrorState,
  LoadingState,
  type StateHeadingLevel,
} from "@/components/states"

export function SettingsBoundary({
  loading,
  failed,
  headingLevel = "none",
  children,
}: {
  loading: string
  failed: string
  headingLevel?: StateHeadingLevel
  children: ReactNode
}) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallback={(_error, retry) => (
            <ErrorState
              headline={failed}
              headingLevel={headingLevel}
              actions={[{ label: "Try again", onClick: retry }]}
            />
          )}
        >
          <Suspense fallback={<LoadingState label={loading} />}>
            {children}
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
