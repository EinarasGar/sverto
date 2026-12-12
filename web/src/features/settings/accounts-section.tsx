import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { useUserId } from "@/auth"
import { PageHeader, Stack } from "@/components/primitives"
import { EmptyState } from "@/components/states"
import type { AccountSummary } from "@/features/accounts/api"
import {
  useAccountsSuspense,
  useSetAccountHidden,
} from "@/features/accounts/api"
import { AccountTypeIcon } from "@/features/accounts/account-type-icon"
import { countOf } from "@/lib/format"

import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"

function AccountRow({
  account,
  onHiddenChange,
}: {
  account: AccountSummary
  onHiddenChange: (hidden: boolean) => void
}) {
  const details = [
    account.accountTypeName,
    account.hidden ? "Hidden" : null,
  ].filter((part) => part !== null)
  return (
    <li>
      <div
        data-slot="settings-account-row"
        data-hidden={account.hidden ? "" : undefined}
      >
        <Link
          to="/accounts/$accountId"
          params={{ accountId: account.accountId }}
          data-slot="item"
        >
          <div data-slot="item-media" data-variant="icon">
            <AccountTypeIcon accountTypeId={account.accountTypeId} />
          </div>
          <div data-slot="item-content">
            <div data-slot="item-title">{account.name}</div>
            {details.length === 0 ? null : (
              <p data-slot="item-description">
                <span data-slot="visually-hidden">, </span>
                {details.join(" · ")}
              </p>
            )}
          </div>
        </Link>
        <Button
          data-variant="ghost"
          data-size="icon-sm"
          aria-label={`${account.hidden ? "Show" : "Hide"} ${account.name}`}
          onClick={() => {
            onHiddenChange(!account.hidden)
          }}
        >
          {account.hidden ? (
            <EyeOffIcon aria-hidden />
          ) : (
            <EyeIcon aria-hidden />
          )}
        </Button>
      </div>
    </li>
  )
}

function AccountGroups() {
  const userId = useUserId()
  const accounts = useAccountsSuspense(userId)
  const setHidden = useSetAccountHidden(userId)

  if (accounts.count === 0) {
    return <EmptyState headline="No accounts yet" headingLevel="none" />
  }

  return accounts.groups
    .filter((group) => group.accounts.length > 0)
    .map((group) => {
      const hiddenCount = group.accounts.filter(
        (account) => account.hidden
      ).length
      return (
        <SettingsGroup
          key={group.accountClass}
          title={group.label}
          note={
            hiddenCount === 0
              ? countOf(group.accounts.length, "account")
              : `${countOf(group.accounts.length, "account")} · ${String(hiddenCount)} hidden`
          }
        >
          <div data-slot="settings-card">
            <ul data-slot="item-rows">
              {group.accounts.map((account) => (
                <AccountRow
                  key={account.accountId}
                  account={account}
                  onHiddenChange={(hidden) => {
                    setHidden.mutate({ accountId: account.accountId, hidden })
                  }}
                />
              ))}
            </ul>
          </div>
        </SettingsGroup>
      )
    })
}

export function AccountsSection() {
  return (
    <Stack gap={8}>
      <PageHeader
        title="Accounts"
        description="Hidden accounts leave your accounts list and pickers. Their transactions and balances still count."
      />
      <SettingsBoundary
        loading="Loading accounts"
        failed="Your accounts could not be loaded"
        headingLevel={2}
      >
        <AccountGroups />
      </SettingsBoundary>
    </Stack>
  )
}
