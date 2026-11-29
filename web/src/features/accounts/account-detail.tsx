import { Suspense, useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { InfoIcon } from "lucide-react"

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
import { AccountRecentTransactions } from "./account-recent"
import { AccountsNotFound } from "./accounts-not-found"
import type { AccountDetail as AccountDetailView } from "./api"
import {
  useAccountConnectorsSuspense,
  useAccountsSuspense,
  useAccountSuspense,
} from "./api"
import { EDIT_ACCOUNT } from "./copy"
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
        description={account.accountTypeName}
        actions={
          <Button
            onClick={() => {
              editor.openEdit(accountId)
            }}
          >
            {EDIT_ACCOUNT}
          </Button>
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
        onDeleted={() => {
          void navigate({ to: "/accounts" })
        }}
      />
    </Stack>
  )
}

// `GET /accounts/{id}` answers 500 for an unknown or deactivated account, so the active
// list decides. Deactivating from this page drops the account from the list before the
// page navigates away, so an account listed on arrival stays found.
function AccountLookup({ accountId }: { accountId: string }) {
  const accounts = useAccountsSuspense(useUserId())
  const listed = accounts.byId[accountId] !== undefined
  const [listedOnArrival] = useState(listed)
  return listed || listedOnArrival ? (
    <AccountScreen accountId={accountId} />
  ) : (
    <AccountsNotFound thing="Account" />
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
