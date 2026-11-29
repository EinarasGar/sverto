import { useSuspenseQueries } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"

import { useUserId } from "@/auth"
import { Figure } from "@/components/figure"
import { usePeriodSearch } from "@/components/layout/search-state"
import {
  DataTable,
  Section,
  Stack,
  STATUS_WORDS,
  type StatusWord,
} from "@/components/primitives"
import { EmptyState } from "@/components/states"
import type {
  AccountBalance,
  AccountBalancesView,
} from "@/features/accounts/api"
import {
  useAccountBalancesSuspense,
  useAccountsSuspense,
} from "@/features/accounts/api"
import { valuedSum } from "@/features/accounts/presentation"
import {
  accountPortfolioHistoryQueryOptions,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"
import { AccountMark } from "@/features/transactions/explore/account-mark"
import { unresolvedAccountRef } from "@/lib/domain/refs"

import type { AccountSyncIndex } from "../api"
import { isSyncTrouble, useAccountSync } from "../api"

type DeactivatedAccount = AccountBalancesView["deactivated"][number]

interface Valued {
  value: number
  holdingCount: number
  ratelessCount: number
}

type PanelRow =
  | {
      kind: "account"
      key: string
      account: AccountBalance
      change: number | null
    }
  | { kind: "deactivated"; key: string; account: DeactivatedAccount }

const NO_RATE = "No exchange rate"

function worth(valued: Valued): number | null {
  return valuedSum(valued.value, valued.holdingCount, valued.ratelessCount)
}

// A property's row carries its loans, as its value does.
function changeOf(
  account: AccountBalance,
  changes: Readonly<Record<string, number | null | undefined>>
): number | null {
  const parts = [account.accountId, ...(account.property?.loanAccountIds ?? [])]
    .map((accountId) => changes[accountId])
    .filter((change) => change !== null && change !== undefined)
  return parts.length === 0 ? null : parts.reduce((sum, part) => sum + part, 0)
}

function magnitude(row: PanelRow): number {
  return row.kind === "account" && row.change !== null
    ? Math.abs(row.change)
    : -1
}

function syncTrouble(
  account: AccountBalance,
  sync: AccountSyncIndex
): StatusWord | undefined {
  return [account.accountId, ...(account.property?.loanAccountIds ?? [])]
    .map((accountId) => sync[accountId])
    .find(isSyncTrouble)
}

// The value already has the ownership share applied; the note says the figure is the
// user's part.
function AccountName({
  account,
  sync,
}: {
  account: AccountBalance
  sync: AccountSyncIndex
}) {
  const trouble = syncTrouble(account, sync)
  return (
    <span data-slot="ledger-account">
      <AccountMark account={account} />
      <Stack gap={0} align="start">
        {account.property === null ? (
          <Link
            to="/accounts/$accountId"
            params={{ accountId: account.accountId }}
          >
            {account.name}
          </Link>
        ) : (
          <Link
            to="/properties/$propertyId"
            params={{ propertyId: account.property.propertyId }}
          >
            {account.name}
          </Link>
        )}
        <span data-slot="cell-note">
          <Figure value={worth(account)} emptyLabel={NO_RATE} />
          {account.isJoint ? (
            <>
              {" · "}
              <Figure
                value={account.ownershipSharePercent}
                kind="percent"
                scale="percent"
                decimals={0}
              />
              {" share"}
            </>
          ) : null}
        </span>
        {trouble === undefined ? null : (
          <span
            data-slot="badge"
            data-variant={
              trouble === "needsAttention" || trouble === "revoked"
                ? "destructive"
                : "outline"
            }
          >
            {STATUS_WORDS[trouble]}
          </span>
        )}
      </Stack>
    </span>
  )
}

export function AccountsPanel() {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const navigate = useNavigate()
  const [period] = usePeriodSearch()
  const view = useAccountBalancesSuspense({ userId, defaultAssetId })
  const sync = useAccountSync(userId)

  // The history is the whole account's, so each change is scaled to the user's share, as
  // the values are. Scaled this way the rows add up to the change above the chart.
  const listed = useAccountsSuspense(userId).accounts
  const histories = useSuspenseQueries({
    queries: listed.map((account) =>
      accountPortfolioHistoryQueryOptions({
        userId,
        accountId: account.accountId,
        defaultAssetId,
        range: period,
      })
    ),
  })
  const changes: Record<string, number | null | undefined> = {}
  listed.forEach((account, index) => {
    const change = histories[index]?.data.change ?? null
    changes[account.accountId] =
      change === null ? null : change * account.ownershipShare
  })

  const rows: PanelRow[] = [
    ...view.accounts
      .map((account): PanelRow => ({
        kind: "account",
        key: account.accountId,
        account,
        change: changeOf(account, changes),
      }))
      .sort((a, b) => magnitude(b) - magnitude(a)),
    // Without them the values would not add up to the net worth above.
    ...view.deactivated.map((account): PanelRow => ({
      kind: "deactivated",
      key: account.accountId,
      account,
    })),
  ]

  return (
    <div data-slot="dashboard-accounts">
      <Section title="Accounts">
        {rows.length === 0 ? (
          <EmptyState
            headline="No accounts yet"
            headingLevel="none"
            actions={[
              {
                label: "Add account",
                kind: "primary",
                onClick: () => {
                  void navigate({ to: "/accounts" })
                },
              },
            ]}
          />
        ) : (
          <DataTable<PanelRow>
            caption="Accounts, by how much each changed over the chart's period"
            rows={rows}
            rowKey={(row) => row.key}
            rowOpen={(row) => {
              if (row.kind === "deactivated") return undefined
              const { account } = row
              return () => {
                void (account.property === null
                  ? navigate({
                      to: "/accounts/$accountId",
                      params: { accountId: account.accountId },
                    })
                  : navigate({
                      to: "/properties/$propertyId",
                      params: { propertyId: account.property.propertyId },
                    }))
              }
            }}
            columns={[
              {
                id: "account",
                header: "Account",
                rowHeader: true,
                cell: (row) =>
                  row.kind === "account" ? (
                    <AccountName account={row.account} sync={sync} />
                  ) : (
                    <span data-slot="ledger-account">
                      <AccountMark
                        account={unresolvedAccountRef(row.account.accountId)}
                      />
                      <Stack gap={0} align="start">
                        {row.account.name}
                        <span data-slot="cell-note">
                          <Figure
                            value={worth(row.account)}
                            emptyLabel={NO_RATE}
                          />
                        </span>
                      </Stack>
                    </span>
                  ),
              },
              {
                id: "change",
                header: "Change",
                numeric: true,
                cell: (row) =>
                  row.kind === "account" ? (
                    <Figure value={row.change} intent="gainLoss" />
                  ) : null,
              },
            ]}
          />
        )}
      </Section>
    </div>
  )
}
