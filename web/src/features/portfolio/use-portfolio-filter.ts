import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { useUserId } from "@/auth"
import { accountsQueryOptions } from "@/features/accounts/api"
import {
  foldHoldings,
  holdingsQueryOptions,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import { propertiesQueryOptions } from "@/features/properties/api"

import {
  buildFilterGroups,
  excludedAccountIds,
  readHiddenAccounts,
  saveHiddenAccounts,
} from "./portfolio-filter"

export function usePortfolioFilter() {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const [hidden, setHiddenState] = useState(() => readHiddenAccounts(userId))
  const { data: holdings } = useQuery(
    holdingsQueryOptions({ userId, defaultAssetId })
  )
  const { data: properties } = useQuery(propertiesQueryOptions(userId))
  const { data: accounts } = useQuery(accountsQueryOptions(userId))

  const groups = useMemo(
    () =>
      holdings === undefined
        ? []
        : buildFilterGroups(
            holdings,
            foldHoldings(holdings, properties),
            new Set(hidden),
            accounts,
            properties
          ),
    [holdings, properties, accounts, hidden]
  )

  // Until holdings, properties and accounts are in, a saved property's loans are unknown
  // and would count as standalone debt, and an emptied account has no row to exclude; the
  // hero and the lists wait rather than show that.
  const excludeAccountIds = useMemo(
    () =>
      hidden.length > 0 &&
      (holdings === undefined ||
        properties === undefined ||
        accounts === undefined)
        ? null
        : excludedAccountIds(groups),
    [hidden, holdings, properties, accounts, groups]
  )

  const setHidden = (next: string[]) => {
    setHiddenState(next)
    saveHiddenAccounts(userId, next)
  }

  return { hidden, setHidden, groups, excludeAccountIds }
}
