import type { QueryClient } from "@tanstack/react-query"

import type { AuthMe } from "@/api"

import { authMeQueryKey } from "./auth-me"
import type { AuthSession } from "./types"

export const TEST_USER_ID = "00000000-0000-0000-0000-000000000000"

export const TEST_SESSION: AuthSession = {
  status: "authenticated",
  isReady: true,
  isAuthenticated: true,
  userId: TEST_USER_ID,
  baseCurrency: "GBP",
  signOut: () => Promise.resolve(),
}

export function seedAuthMe(
  queryClient: QueryClient,
  overrides: Partial<AuthMe> = {}
): QueryClient {
  queryClient.setQueryData<AuthMe>(authMeQueryKey, {
    user_id: TEST_USER_ID,
    role: "user",
    onboarding_version: 0,
    default_asset: null,
    ai_features_enabled: false,
    ...overrides,
  })
  return queryClient
}
