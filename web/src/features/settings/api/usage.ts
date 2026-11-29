import { useSuspenseQuery } from "@tanstack/react-query"

import type { AiUsageMetric, AiUsageResponse, AiUsageWindow } from "@/api"
import { AIApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { UserId } from "@/lib/query"
import { apiQueryOptions, queryKeys, STALE_TIMES } from "@/lib/query"

export type UsageWindowId = "hourly" | "monthly"

export interface UsageMetricView {
  readonly used: number
  readonly limit: number
  // Null when the server reports no limit, so nothing is drawn as a share of zero.
  readonly ratio: number | null
}

export interface UsageWindowView {
  readonly id: UsageWindowId
  readonly label: string
  // Epoch milliseconds; null when the server sent an unparseable stamp.
  readonly resetAt: number | null
  readonly input: UsageMetricView
  readonly output: UsageMetricView
}

export interface AiUsageView {
  readonly windows: readonly UsageWindowView[]
}

// The server releases a failed model call's token reservation, which can leave `used` below zero.
function toMetric(metric: AiUsageMetric): UsageMetricView {
  const used = Math.max(0, metric.used)
  return {
    used,
    limit: metric.limit,
    ratio: metric.limit > 0 ? used / metric.limit : null,
  }
}

function toWindow(
  id: UsageWindowId,
  label: string,
  window: AiUsageWindow
): UsageWindowView {
  const parsed = Date.parse(window.reset_at)
  return {
    id,
    label,
    resetAt: Number.isNaN(parsed) ? null : parsed,
    input: toMetric(window.input),
    output: toMetric(window.output),
  }
}

export function buildAiUsage(response: AiUsageResponse): AiUsageView {
  return {
    windows: [
      toWindow("hourly", "Hourly", response.hourly),
      toWindow("monthly", "Monthly", response.monthly),
    ],
  }
}

export function aiUsageQueryOptions(userId: UserId) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).ai.usage(),
    staleTime: STALE_TIMES.short,
    fetch: async ({ signal }): Promise<AiUsageView> => {
      const response = await api(AIApiFactory).getUsage(userId, { signal })
      return buildAiUsage(response.data)
    },
    meta: { errorContext: "Myra usage could not be loaded" },
  })
}

export function useAiUsageSuspense(userId: UserId): AiUsageView {
  return useSuspenseQuery(aiUsageQueryOptions(userId)).data
}
