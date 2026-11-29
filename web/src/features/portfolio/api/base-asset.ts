import { useSuspenseQuery } from "@tanstack/react-query"

import type { AuthMe } from "@/api"
import { authMeQueryOptions } from "@/auth"

export function baseAssetIdOf(me: AuthMe | undefined): number | null {
  return me?.default_asset?.id ?? null
}

export function useBaseAssetId(): number | null {
  return baseAssetIdOf(useSuspenseQuery(authMeQueryOptions()).data)
}

export function useRequiredBaseAssetId(): number {
  const assetId = useBaseAssetId()
  if (assetId === null) {
    throw new Error(
      "This account has no base currency. Render portfolio figures behind the onboarding guard, or use useBaseAssetId() and handle null."
    )
  }
  return assetId
}
