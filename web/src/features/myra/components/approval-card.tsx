import { useId } from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import { CheckIcon, XIcon } from "lucide-react"

import { isCurrencyAssetType } from "@/lib/domain/refs"
import { formatDateStamp } from "@/lib/format"
import { Figure } from "@/components/figure"
import { DescriptionList } from "@/components/primitives"
import { useAccounts } from "@/features/accounts/api"
import { assetQueryOptions } from "@/features/assets/api"
import { categoriesQueryOptions } from "@/features/categories/api"
import { AccountMark } from "@/features/transactions/explore/account-mark"

import { toProposalView, type ProposalField, type ProposalPart } from "../api"
import { APPROVAL_NOTE, APPROVE, APPROVED, DENIED, DENY } from "../copy"

function AssetAmount({
  value,
  assetId,
}: {
  value: number
  assetId: number | null
}) {
  const asset = useQuery({
    ...assetQueryOptions(assetId ?? 0),
    enabled: assetId !== null,
  })

  if (assetId === null || asset.data === undefined) {
    return <Figure value={value} kind="plain" />
  }
  if (isCurrencyAssetType(asset.data.assetType.id)) {
    return <Figure value={value} kind="money" currency={asset.data.ticker} />
  }
  return <Figure value={value} kind="units" ticker={asset.data.ticker} />
}

function AssetName({ assetId }: { assetId: number }) {
  const asset = useQuery(assetQueryOptions(assetId))
  return <>{asset.data?.ticker ?? `Asset ${String(assetId)}`}</>
}

function CategoryName({
  categoryId,
  userId,
}: {
  categoryId: number
  userId: string
}) {
  const categories = useQuery(categoriesQueryOptions(userId))
  const name = categories.data?.find(
    (category) => category.id === categoryId
  )?.name
  return <>{name ?? `Category ${String(categoryId)}`}</>
}

function AccountName({
  accountId,
  userId,
}: {
  accountId: string
  userId: string
}) {
  const account = useAccounts(userId).data?.byId[accountId]
  if (account === undefined) return <>{accountId}</>
  return (
    <span data-slot="ledger-account">
      <AccountMark account={account} />
      {account.name}
    </span>
  )
}

function FieldValue({
  field,
  userId,
}: {
  field: ProposalField
  userId: string
}) {
  switch (field.value.kind) {
    case "amount":
      return (
        <AssetAmount value={field.value.value} assetId={field.value.assetId} />
      )
    case "account":
      return <AccountName accountId={field.value.accountId} userId={userId} />
    case "category":
      return (
        <CategoryName categoryId={field.value.categoryId} userId={userId} />
      )
    case "asset":
      return <AssetName assetId={field.value.assetId} />
    case "date":
      return <>{formatDateStamp(field.value.value, { year: "always" })}</>
    case "text":
      return <>{field.value.text}</>
  }
}

export function ProposalCard({
  proposal,
  userId,
  busy,
  onRespond,
}: {
  proposal: ProposalPart
  userId: string
  busy: boolean
  onRespond: (toolCallIds: readonly string[], approved: boolean) => void
}) {
  const view = toProposalView(proposal)
  const headingId = useId()
  const pending = proposal.decision === "pending"

  // Once an amount is drawn with its asset's symbol or ticker, the asset is not listed
  // again beside it.
  const fields = [...view.fields, ...view.extras]
  const amountAssetId =
    fields.flatMap((field) =>
      field.value.kind === "amount" && field.value.assetId !== null
        ? [field.value.assetId]
        : []
    )[0] ?? null
  const amountAsset = useQuery({
    ...assetQueryOptions(amountAssetId ?? 0),
    enabled: amountAssetId !== null,
  })
  const shown = fields.filter(
    (field) =>
      !(
        amountAsset.data !== undefined &&
        field.value.kind === "asset" &&
        field.value.assetId === amountAssetId
      )
  )

  return (
    <article
      data-slot="myra-proposal"
      data-testid="proposal"
      data-decision={proposal.decision}
      aria-labelledby={headingId}
    >
      <div data-slot="myra-proposal-header">
        <h4 id={headingId}>{view.title}</h4>
        {pending ? (
          <p>{APPROVAL_NOTE}</p>
        ) : (
          <span data-slot="badge" data-variant="outline">
            {proposal.decision === "approved" ? (
              <CheckIcon aria-hidden="true" />
            ) : (
              <XIcon aria-hidden="true" />
            )}
            {proposal.decision === "approved" ? APPROVED : DENIED}
          </span>
        )}
      </div>
      <DescriptionList
        items={shown.map((field) => ({
          id: field.key,
          term: field.label,
          details: <FieldValue field={field} userId={userId} />,
        }))}
      />
      {pending ? (
        <div data-slot="myra-proposal-actions">
          <Button
            data-variant={view.destructive ? "destructive" : "solid"}
            disabled={busy}
            onClick={() => {
              onRespond([proposal.toolCallId], true)
            }}
          >
            {APPROVE}
          </Button>
          <Button
            disabled={busy}
            onClick={() => {
              onRespond([proposal.toolCallId], false)
            }}
          >
            {DENY}
          </Button>
        </div>
      ) : null}
    </article>
  )
}
