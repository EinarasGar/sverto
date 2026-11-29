import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"

import { Figure } from "@/components/figure"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import {
  ConfirmDialog,
  DataTable,
  DescriptionList,
  Stack,
} from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { assetQueryOptions } from "@/features/assets/api"
import { formatDateTimeStamp } from "@/lib/format"
import type { AccountId, AssetId, TransactionId, UserId } from "@/lib/query"

import { useCategoryNames } from "../explore/category-names"

import type { ReadyReceipt, ReceiptLine } from "./api"
import {
  useAddReceipt,
  useCompleteQuickUpload,
  useMergeQuickUpload,
} from "./api"
import { AddReceipt } from "./add-receipt"
import { receiptDate, receiptTitle } from "./presentation"
import { ReceiptMatches } from "./receipt-matches"

// The upload list carries no lookup tables, so the currency is looked up per asset.
export function ReceiptAmount({
  amount,
  assetId,
}: {
  amount: number | null
  assetId: AssetId | null
}) {
  const asset = useQuery({
    ...assetQueryOptions(assetId ?? 0),
    enabled: assetId !== null,
  })
  if (amount === null) return null
  const ticker = asset.data?.ticker
  if (assetId !== null && ticker === undefined) return null
  return ticker === undefined ? (
    <Figure value={amount} kind="units" />
  ) : (
    <Figure value={amount} kind="money" currency={ticker} />
  )
}

export function ReceiptSheet({
  userId,
  receipt,
  open,
  onOpenChange,
}: {
  userId: UserId
  receipt: ReadyReceipt | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const merge = useMergeQuickUpload(userId)
  const complete = useCompleteQuickUpload(userId)
  const add = useAddReceipt(userId)
  const categoryNames = useCategoryNames(userId)
  const isBusy = merge.isPending || complete.isPending || add.isPending

  const onAdd = (accountId: AccountId) => {
    if (receipt?.mergeDraft === null || receipt?.assetId === null) return
    if (receipt === null) return
    add.mutate(
      {
        quickUploadId: receipt.quickUploadId,
        receipt: receipt.mergeDraft,
        accountId,
        assetId: receipt.assetId,
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast.add({ type: "success", title: "Receipt added" })
        },
      }
    )
  }

  const onMerge = (transactionId: TransactionId) => {
    if (receipt?.mergeDraft === null || receipt === null) return
    merge.mutate(
      {
        quickUploadId: receipt.quickUploadId,
        request: { ...receipt.mergeDraft, transaction_id: transactionId },
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast.add({ type: "success", title: "Receipt merged" })
        },
      }
    )
  }

  const lineAmount = (line: ReceiptLine) => (
    <ReceiptAmount amount={line.amount} assetId={receipt?.assetId ?? null} />
  )

  return (
    <AdaptiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={receipt === null ? "Receipt" : receiptTitle(receipt)}
      footer={
        receipt === null ? null : (
          <ConfirmDialog
            trigger={<Button disabled={isBusy}>Discard receipt</Button>}
            title="Discard this receipt?"
            description="This cannot be undone."
            confirmLabel="Discard receipt"
            onConfirm={async () => {
              await complete.mutateAsync({
                quickUploadId: receipt.quickUploadId,
                accepted: false,
              })
              onOpenChange(false)
              toast.add({ type: "success", title: "Receipt discarded" })
            }}
          />
        )
      }
    >
      {receipt === null ? null : (
        <Stack gap={6}>
          <DescriptionList
            items={[
              ...(receipt.receiptDate === null
                ? []
                : [
                    {
                      id: "receipt-date",
                      term: "Receipt date",
                      details: receiptDate(receipt),
                    },
                  ]),
              {
                id: "uploaded",
                term: "Uploaded",
                details: formatDateTimeStamp(receipt.uploadedAt),
              },
              {
                id: "total",
                term: "Total",
                details: (
                  <ReceiptAmount
                    amount={receipt.total}
                    assetId={receipt.assetId}
                  />
                ),
              },
            ]}
          />
          <DataTable<ReceiptLine>
            caption="Lines"
            rows={receipt.lines}
            rowKey={(line) => String(receipt.lines.indexOf(line))}
            columns={[
              {
                id: "item",
                header: "Item",
                rowHeader: true,
                cell: (line) => line.description ?? receiptTitle(receipt),
              },
              {
                id: "category",
                header: "Category",
                cell: (line) =>
                  line.categoryId === null
                    ? ""
                    : (categoryNames(line.categoryId) ?? ""),
              },
              {
                id: "amount",
                header: "Amount",
                numeric: true,
                cell: lineAmount,
              },
            ]}
          />
          <ReceiptMatches
            userId={userId}
            quickUploadId={receipt.quickUploadId}
            draft={receipt.mergeDraft}
            isBusy={isBusy}
            onMerge={onMerge}
          />
          {receipt.mergeDraft === null || receipt.assetId === null ? null : (
            <AddReceipt
              key={receipt.quickUploadId}
              userId={userId}
              receipt={receipt}
              isBusy={isBusy}
              onAdd={onAdd}
            />
          )}
        </Stack>
      )}
    </AdaptiveSheet>
  )
}
