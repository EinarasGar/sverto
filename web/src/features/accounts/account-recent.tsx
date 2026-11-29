import { useMemo } from "react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { RecentTransactions } from "@/features/dashboard"
import type { LedgerFilterToken } from "@/features/transactions/api"
import { useLedger } from "@/features/transactions/api"
import { formatCount } from "@/lib/format"

const RECENT_LIMIT = 5

export function AccountRecentTransactions({
  accountId,
  accountName,
  title,
}: {
  accountId: string
  accountName: string
  title?: string
}) {
  const userId = useUserId()
  const tokens = useMemo(
    (): LedgerFilterToken[] => [
      { key: "account", accountId, label: accountName },
    ],
    [accountId, accountName]
  )
  const total = useLedger({ userId, tokens, limit: RECENT_LIMIT }).totalResults
  const more = total === undefined || total > RECENT_LIMIT

  return (
    <RecentTransactions
      title={title}
      tokens={tokens}
      emptyBody="No transactions yet"
      {...(more
        ? {
            viewAll: (
              <Button
                render={
                  <Link to="/transactions" search={{ account: accountId }} />
                }
              >
                {total === undefined
                  ? "View all transactions"
                  : `View all ${formatCount(total)} transactions`}
              </Button>
            ),
          }
        : {})}
    />
  )
}
