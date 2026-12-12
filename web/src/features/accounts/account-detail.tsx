import { Suspense } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import { EllipsisIcon, InfoIcon } from "lucide-react"

import { useBaseCurrency, useUserId } from "@/auth"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { PageHeader, PageHeaderBackLink, Stack } from "@/components/primitives"
import { LoadingState } from "@/components/states"
import {
  useAccountPortfolioOverviewSuspense,
  useHoldingsSuspense,
  useRequiredBaseAssetId,
} from "@/features/portfolio/api"

import { AccountConnection } from "./account-connection"
import { AccountCurrencies } from "./account-currencies"
import { AccountEditor } from "./account-editor"
import { AccountFacts } from "./account-facts"
import { AccountHero } from "./account-hero"
import { AccountHoldings } from "./account-holdings"
import { accountHiddenToast } from "./account-toasts"
import { AccountRecentTransactions } from "./account-recent"
import { AccountsNotFound } from "./accounts-not-found"
import type { AccountDetail as AccountDetailView } from "./api"
import {
  useAccountConnectorsSuspense,
  useAccountsSuspense,
  useAccountSuspense,
  useSetAccountHidden,
} from "./api"
import {
  DELETE_ACCOUNT,
  EDIT_ACCOUNT,
  HIDE_ACCOUNT,
  SHOW_ACCOUNT,
} from "./copy"
import { holdingsBalance, ratelessNotice } from "./presentation"
import { useAccountEditor } from "./use-account-editor"

const LOADING = <LoadingState label="Loading account" />

function AccountBody({ account }: { account: AccountDetailView }) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const baseCurrency = useBaseCurrency()
  const { accountId } = account
  const overview = useAccountPortfolioOverviewSuspense({
    userId,
    accountId,
    defaultAssetId,
  })
  const whole = useHoldingsSuspense({
    userId,
    defaultAssetId,
    applyOwnershipShare: false,
  }).byAccountId[accountId]
  const shared = useHoldingsSuspense({ userId, defaultAssetId }).byAccountId[
    accountId
  ]
  const everHeld = useHoldingsSuspense({
    userId,
    defaultAssetId,
    applyOwnershipShare: false,
    includeZeroBalances: true,
  }).byAccountId[accountId]
  const ratelessCount = whole?.ratelessCount ?? 0

  return (
    <Stack gap={6}>
      {ratelessCount > 0 ? (
        <div role="status" data-slot="alert">
          <InfoIcon />
          <div data-slot="alert-title">
            {ratelessNotice(ratelessCount, baseCurrency)}
          </div>
        </div>
      ) : null}
      <PanelBoundary pending={LOADING}>
        <AccountHero
          accountId={accountId}
          accountClass={account.accountClass}
          balance={holdingsBalance(whole)}
        />
      </PanelBoundary>
      <AccountFacts account={account} overview={overview} shared={shared} />
      <AccountCurrencies
        accountId={accountId}
        holdings={everHeld?.holdings ?? []}
      />
      <AccountHoldings
        accountId={accountId}
        overview={overview}
        whole={whole}
      />
      <AccountRecentTransactions
        accountId={accountId}
        accountName={account.name}
      />
    </Stack>
  )
}

function AccountConnectionLine({ accountId }: { accountId: string }) {
  const connector =
    useAccountConnectorsSuspense(useUserId()).byAccountId[accountId]
  return connector === undefined ? null : (
    <AccountConnection connector={connector} />
  )
}

function AccountScreen({ accountId }: { accountId: string }) {
  const userId = useUserId()
  const account = useAccountSuspense({ userId, accountId })
  const editor = useAccountEditor()
  const navigate = useNavigate()
  const setHidden = useSetAccountHidden(userId)

  const toggleHidden = () => {
    const hidden = !account.hidden
    setHidden.mutate(
      { accountId, hidden },
      {
        onSuccess: () => {
          accountHiddenToast(account.name, hidden)
        },
      }
    )
  }

  return (
    <Stack gap={6}>
      <PageHeader
        back={
          <PageHeaderBackLink
            render={<Link to="/accounts" activeOptions={{ exact: true }} />}
          >
            Accounts
          </PageHeaderBackLink>
        }
        title={account.name}
        description={
          account.hidden
            ? `${account.accountTypeName} · Hidden`
            : account.accountTypeName
        }
        actions={
          <>
            <Button
              onClick={() => {
                editor.openEdit(accountId)
              }}
            >
              {EDIT_ACCOUNT}
            </Button>
            <Menu>
              <MenuTrigger aria-label={`More for ${account.name}`}>
                <EllipsisIcon aria-hidden />
              </MenuTrigger>
              <MenuContent className="min-w-44" align="end" sideOffset={4}>
                <MenuItem
                  disabled={setHidden.isPending}
                  onSelect={toggleHidden}
                >
                  {account.hidden ? SHOW_ACCOUNT : HIDE_ACCOUNT}
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  data-variant="destructive"
                  onSelect={() => {
                    void navigate({
                      to: "/accounts/$accountId/delete",
                      params: { accountId },
                    })
                  }}
                >
                  {DELETE_ACCOUNT}
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        }
      />
      <PanelBoundary pending={<></>}>
        <AccountConnectionLine accountId={accountId} />
      </PanelBoundary>
      <PanelBoundary pending={LOADING}>
        <AccountBody account={account} />
      </PanelBoundary>
      <AccountEditor
        userId={userId}
        mode={editor.mode}
        open={editor.open}
        onOpenChange={editor.setOpen}
      />
    </Stack>
  )
}

function AccountLookup({ accountId }: { accountId: string }) {
  const accounts = useAccountsSuspense(useUserId())
  return accounts.byId[accountId] === undefined ? (
    <AccountsNotFound thing="Account" />
  ) : (
    <AccountScreen accountId={accountId} />
  )
}

export function AccountDetail({ accountId }: { accountId: string }) {
  return (
    <div data-slot="account">
      <Suspense fallback={LOADING}>
        <AccountLookup key={accountId} accountId={accountId} />
      </Suspense>
    </div>
  )
}
