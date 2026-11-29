import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { PageHeader, Stack } from "@/components/primitives"
import { NetWorthHero } from "@/features/portfolio/net-worth-hero"
import { LEDGER_PAGE_SIZE, useLedger } from "@/features/transactions/api"
import {
  NEW_TRANSACTION,
  useTransactionEditor,
} from "@/features/transactions/editor"

import { AccountsPanel } from "./components/accounts-panel"
import { NeedsYouStrip } from "./components/needs-you-strip"
import { PanelSkeleton } from "./components/panel-skeleton"
import { RecentPanel } from "./components/recent-panel"
import { UploadReceiptButton } from "./components/upload-receipt-button"

export function DashboardScreen() {
  // The Transactions page's first page, so neither costs a second request.
  const ledger = useLedger({ userId: useUserId(), limit: LEDGER_PAGE_SIZE })
  const editor = useTransactionEditor()

  const hasTransactions =
    !ledger.isPending && !ledger.isError && !ledger.isEmpty

  return (
    <div data-slot="dashboard">
      <Stack gap={6}>
        <PageHeader
          title="Home"
          actions={
            hasTransactions ? (
              <>
                <UploadReceiptButton />
                <Button
                  data-variant="solid"
                  onClick={() => {
                    editor.openCreate()
                  }}
                >
                  {NEW_TRANSACTION}
                </Button>
              </>
            ) : undefined
          }
        />
        <NetWorthHero />
        <NeedsYouStrip />
        <div data-slot="dashboard-columns">
          <PanelBoundary pending={<PanelSkeleton title="Accounts" lines={8} />}>
            <AccountsPanel />
          </PanelBoundary>
          <PanelBoundary
            pending={<PanelSkeleton title="Recent transactions" />}
          >
            <RecentPanel ledger={ledger} editor={editor} />
          </PanelBoundary>
        </div>
      </Stack>
    </div>
  )
}
