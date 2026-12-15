import { useMemo, useState } from "react"

import { Figure } from "@/components/figure"
import { useShellWidth } from "@/components/layout/breakpoints"
import { DataTable, Section, Stack } from "@/components/primitives"
import { countOf, formatDateStamp } from "@/lib/format"
import type { UserId } from "@/lib/query"

import { nativeFigureProps } from "../api"
import type { HeldTransaction, ReadyReceipt } from "./api"
import {
  isReceiptFailed,
  isReceiptWorking,
  readyReceipts,
  useHeldTransactions,
  useQuickUploads,
} from "./api"
import { HeldSheet } from "./held-sheet"
import { receiptDate, receiptTitle } from "./presentation"
import { ReceiptAmount, ReceiptSheet } from "./receipt-sheet"

type PendingItem =
  | { readonly kind: "receipt"; readonly receipt: ReadyReceipt }
  | { readonly kind: "held"; readonly held: HeldTransaction }

function itemKey(item: PendingItem): string {
  return item.kind === "receipt"
    ? `receipt:${item.receipt.quickUploadId}`
    : `held:${item.held.id}`
}

function itemTitle(item: PendingItem): string {
  return item.kind === "receipt"
    ? receiptTitle(item.receipt)
    : item.held.description
}

function itemDate(item: PendingItem): Date | null {
  return item.kind === "receipt" ? item.receipt.receiptDate : item.held.date
}

function itemDateText(item: PendingItem): string {
  if (item.kind === "receipt") return receiptDate(item.receipt)
  return formatDateStamp(item.held.date, { year: "always" })
}

function itemKind(item: PendingItem): string {
  if (item.kind === "held")
    return item.held.awaitingApproval
      ? `Add this payment from ${item.held.providerName}?`
      : `Possible duplicate from ${item.held.providerName}`
  return `Receipt, ${countOf(item.receipt.lines.length, "line")}`
}

function progressNote(working: number, failed: number): string {
  const parts: string[] = []
  if (working > 0) parts.push(`Reading ${countOf(working, "receipt")}.`)
  if (failed === 1) {
    parts.push("1 receipt could not be read. Try it again from Upload receipt.")
  } else if (failed > 1) {
    parts.push(
      `${String(failed)} receipts could not be read. Try them again from Upload receipt.`
    )
  }
  return parts.join(" ")
}

export function PendingSection({ userId }: { userId: UserId }) {
  const wide = useShellWidth() !== "phone"
  const uploads = useQuickUploads(userId)
  const held = useHeldTransactions(userId)
  const [shown, setShown] = useState<PendingItem | null>(null)
  const [open, setOpen] = useState(false)

  const data = uploads.data
  const items = useMemo(() => {
    const all: PendingItem[] = [
      ...readyReceipts(data ?? []).map((receipt): PendingItem => ({
        kind: "receipt",
        receipt,
      })),
      ...held.map((entry): PendingItem => ({ kind: "held", held: entry })),
    ]
    return all.sort(
      (a, b) => (itemDate(b)?.getTime() ?? 0) - (itemDate(a)?.getTime() ?? 0)
    )
  }, [data, held])
  const note = progressNote(
    data?.filter(isReceiptWorking).length ?? 0,
    data?.filter(isReceiptFailed).length ?? 0
  )

  if (items.length === 0 && note === "" && !open) return null

  return (
    <div data-slot="pending">
      <Section title="To review">
        <Stack gap={4}>
          {note === "" ? null : <p role="status">{note}</p>}
          {items.length === 0 ? null : (
            <DataTable<PendingItem>
              caption="To review"
              rows={items}
              rowKey={itemKey}
              rowLabel={itemTitle}
              currentRowKey={open && shown !== null ? itemKey(shown) : null}
              onRowActivate={(item) => {
                setShown(item)
                setOpen(true)
              }}
              columns={[
                {
                  id: "description",
                  header: "Description",
                  rowHeader: true,
                  cell: (item) =>
                    wide ? (
                      itemTitle(item)
                    ) : (
                      <Stack gap={1}>
                        <span>{itemTitle(item)}</span>
                        <span>
                          {[itemKind(item), itemDateText(item)]
                            .filter((part) => part !== "")
                            .join(" · ")}
                        </span>
                      </Stack>
                    ),
                },
                {
                  id: "kind",
                  header: "Type",
                  showFrom: "stacked",
                  cell: itemKind,
                },
                {
                  id: "date",
                  header: "Date",
                  showFrom: "stacked",
                  cell: itemDateText,
                },
                {
                  id: "amount",
                  header: "Amount",
                  numeric: true,
                  cell: (item) =>
                    item.kind === "receipt" ? (
                      <ReceiptAmount
                        amount={item.receipt.total}
                        assetId={item.receipt.assetId}
                      />
                    ) : (
                      <Figure {...nativeFigureProps(item.held.amount)} />
                    ),
                },
              ]}
            />
          )}
        </Stack>
      </Section>
      <ReceiptSheet
        userId={userId}
        receipt={shown?.kind === "receipt" ? shown.receipt : null}
        open={open && shown?.kind === "receipt"}
        onOpenChange={setOpen}
      />
      <HeldSheet
        userId={userId}
        held={shown?.kind === "held" ? shown.held : null}
        open={open && shown?.kind === "held"}
        onOpenChange={setOpen}
      />
    </div>
  )
}
