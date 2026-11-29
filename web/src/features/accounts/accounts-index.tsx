import { useMemo, useState } from "react"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { PageHeader, Stack } from "@/components/primitives"
import { EmptyState } from "@/components/states"
import { useRequiredBaseAssetId } from "@/features/portfolio/api"
import { ADD_PROPERTY, PropertyCreateSheet } from "@/features/properties"

import { AccountEditor } from "./account-editor"
import { AccountListSkeleton } from "./account-list-skeleton"
import { AccountList } from "./account-list"
import { useAccountBalancesSuspense, useAccountConnectorsSuspense } from "./api"
import { NEW_ACCOUNT } from "./copy"
import { accountGroups, accountIndexRow } from "./rows"
import { useAccountEditor } from "./use-account-editor"

function AccountsBody({ onAddAccount }: { onAddAccount: () => void }) {
  const userId = useUserId()
  const defaultAssetId = useRequiredBaseAssetId()
  const balances = useAccountBalancesSuspense({ userId, defaultAssetId })
  const connectors = useAccountConnectorsSuspense(userId)

  const groups = useMemo(() => accountGroups(balances), [balances])
  const toRow = useMemo(() => accountIndexRow(connectors), [connectors])

  if (balances.accounts.length === 0) {
    return (
      <EmptyState
        headline="No accounts yet"
        actions={[
          { label: NEW_ACCOUNT, kind: "primary", onClick: onAddAccount },
        ]}
      />
    )
  }

  return <AccountList groups={groups} toRow={toRow} />
}

export function AccountsIndex() {
  const userId = useUserId()
  const editor = useAccountEditor()
  const [addingProperty, setAddingProperty] = useState(false)

  return (
    <Stack gap={6}>
      <PageHeader
        title="Accounts"
        actions={
          <>
            <Button
              onClick={() => {
                setAddingProperty(true)
              }}
            >
              {ADD_PROPERTY}
            </Button>
            <Button
              data-variant="solid"
              onClick={() => {
                editor.openCreate()
              }}
            >
              {NEW_ACCOUNT}
            </Button>
          </>
        }
      />
      <PanelBoundary pending={<AccountListSkeleton />}>
        <AccountsBody
          onAddAccount={() => {
            editor.openCreate()
          }}
        />
      </PanelBoundary>
      <AccountEditor
        userId={userId}
        mode={editor.mode}
        open={editor.open}
        onOpenChange={editor.setOpen}
      />
      <PropertyCreateSheet
        open={addingProperty}
        onOpenChange={setAddingProperty}
      />
    </Stack>
  )
}
