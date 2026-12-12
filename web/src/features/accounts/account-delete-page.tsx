import { Suspense, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { PageHeader, PageHeaderBackLink, Row } from "@/components/primitives"
import { ErrorState, LoadingState } from "@/components/states"
import { countOf } from "@/lib/format"

import { accountDeletedToast } from "./account-toasts"
import { AccountsNotFound } from "./accounts-not-found"
import type { AccountDeletionPreview, AccountSummary } from "./api"
import {
  accountDeletionPreviewQueryOptions,
  useAccountsSuspense,
  useDeleteAccount,
} from "./api"
import { DELETE_ACCOUNT } from "./copy"

const LOADING = <LoadingState label="Loading account" />

function consequences(preview: AccountDeletionPreview, name: string): string[] {
  const lines = [
    preview.erasedTransactions > 0
      ? `${countOf(preview.erasedTransactions, "transaction")} recorded only in this account will be erased.`
      : null,
    preview.replacedTransactions > 0
      ? `${countOf(preview.replacedTransactions, "transaction")} shared with other accounts will be replaced: transfers with this account become transfers from or to “${name}”, and the other account keeps its money.`
      : null,
    preview.repricedTransfers > 0
      ? `${countOf(preview.repricedTransfers, "asset move")} will be priced at market value on their transfer date, which changes gains in the receiving account.`
      : null,
    preview.deletesProperty
      ? "The property and its value history are deleted too; linked loans stay as accounts."
      : null,
  ].filter((line) => line !== null)
  return lines.length === 0
    ? ["No transactions are recorded in this account."]
    : lines
}

function DeleteAccountScreen({ account }: { account: AccountSummary }) {
  const userId = useUserId()
  const navigate = useNavigate()
  const { accountId, name } = account
  const preview = useQuery(
    accountDeletionPreviewQueryOptions({ userId, accountId })
  )
  const remove = useDeleteAccount(userId)

  const confirm = () =>
    remove.mutateAsync({ accountId }).then(
      async () => {
        accountDeletedToast(name)
        await navigate({ to: "/accounts" })
      },
      () => undefined
    )

  return (
    <>
      <PageHeader
        back={
          <PageHeaderBackLink
            render={
              <Link
                to="/accounts/$accountId"
                params={{ accountId }}
                activeOptions={{ exact: true }}
              />
            }
          >
            {name}
          </PageHeaderBackLink>
        }
        title={`Delete ${name}?`}
      />
      <div data-slot="account-delete">
        <p data-slot="account-delete-lead">
          The account is deleted for good. This can’t be undone.
        </p>
        {preview.isPending ? (
          <LoadingState label="Checking what changes" />
        ) : preview.isError ? (
          <ErrorState
            headline="What deleting this account changes could not be loaded"
            headingLevel="none"
            actions={[
              {
                label: "Try again",
                onClick: () => {
                  void preview.refetch()
                },
              },
            ]}
          />
        ) : (
          <ul data-slot="account-delete-consequences">
            {consequences(preview.data, name).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        <Row justify="end" wrap>
          <Button
            render={
              <Link
                to="/accounts/$accountId"
                params={{ accountId }}
                activeOptions={{ exact: true }}
              />
            }
          >
            Cancel
          </Button>
          <Button
            data-variant="destructive"
            disabled={
              preview.data === undefined ||
              preview.isFetching ||
              remove.isPending
            }
            onClick={confirm}
          >
            {DELETE_ACCOUNT}
          </Button>
        </Row>
      </div>
    </>
  )
}

function DeleteAccountLookup({ accountId }: { accountId: string }) {
  const accounts = useAccountsSuspense(useUserId())
  const [account] = useState(() => accounts.byId[accountId])
  return account === undefined ? (
    <AccountsNotFound thing="Account" />
  ) : (
    <DeleteAccountScreen account={account} />
  )
}

export function AccountDeletePage({ accountId }: { accountId: string }) {
  return (
    <div data-slot="account">
      <Suspense fallback={LOADING}>
        <DeleteAccountLookup key={accountId} accountId={accountId} />
      </Suspense>
    </div>
  )
}
