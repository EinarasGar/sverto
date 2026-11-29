import { startTransition } from "react"

import { useBaseCurrency, useUserId } from "@/auth"
import { HeroChart, type ChartPeriod } from "@/components/chart"
import { usePeriodSearch } from "@/components/layout/search-state"
import {
  historyChartPoints,
  useAccountPortfolioHistorySuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import type { AccountClass } from "@/lib/domain/accounts"

import { accountBalanceLabel } from "./presentation"

export function AccountHero({
  accountId,
  accountClass,
  balance,
}: {
  accountId: string
  accountClass: AccountClass
  balance: number | null
}) {
  const [period, setPeriod] = usePeriodSearch()
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const baseCurrency = useBaseCurrency()
  const noRateLabel = `No exchange rate to ${baseCurrency}`
  const series = useAccountPortfolioHistorySuspense({
    userId,
    accountId,
    defaultAssetId,
    range: period,
  })

  return (
    <HeroChart
      data={balance === null ? [] : historyChartPoints(series)}
      currency={baseCurrency}
      label={accountBalanceLabel(accountClass)}
      value={balance}
      shape={accountClass === "liabilities" ? "liability" : "asset"}
      size="tall"
      period={period}
      onPeriodChange={(next: ChartPeriod) => {
        startTransition(() => {
          setPeriod(next)
        })
      }}
      {...(balance === null
        ? { emptyLabel: noRateLabel, valueEmptyLabel: noRateLabel }
        : {})}
    />
  )
}
