import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible"
import { ChevronRightIcon } from "lucide-react"

import type { IdentifiableImportPendingTransaction } from "@/api"
import { Stack } from "@/components/primitives"
import { countOf, formatDateStamp, formatMoney } from "@/lib/format"

import { signedQuantity } from "./changes"
import { VirtualList } from "./virtual-list"

const ROW_ESTIMATE = 44

const CURRENCY_CODES = new Set(Intl.supportedValuesOf("currency"))
const WHOLE_PENCE = /^-?\d+(\.\d{1,2})?$/

// The asset is still the statement's own word for it. A currency code with an amount no
// finer than its pence is drawn as money; anything else keeps what the statement said.
function legText(quantity: string, assetRef: string): string {
  return CURRENCY_CODES.has(assetRef) && WHOLE_PENCE.test(quantity)
    ? formatMoney(Number(quantity), { currency: assetRef })
    : `${signedQuantity(quantity)} ${assetRef}`
}

function PendingRow({ row }: { row: IdentifiableImportPendingTransaction }) {
  return (
    <div data-slot="import-pending-row">
      <span data-slot="cell-muted">{formatDateStamp(row.date)}</span>
      <span>{row.description ?? row.account_ref}</span>
      <Stack gap={0} align="end">
        {row.legs.map((leg, index) => (
          <span key={`${leg.asset_ref}:${String(index)}`}>
            {legText(leg.quantity, leg.asset_ref)}
          </span>
        ))}
      </Stack>
    </div>
  )
}

function span(rows: readonly IdentifiableImportPendingTransaction[]): string {
  const days = rows.map((row) => row.date).sort()
  const first = days[0]
  const last = days.at(-1)
  if (first === undefined || last === undefined) return ""
  const from = formatDateStamp(first)
  const to = formatDateStamp(last)
  return from === to ? from : `${from} to ${to}`
}

// The rows that cannot be imported until a question is answered: what the person looks
// at to recognise the account or asset being asked about.
export function ImportPendingRows({
  rows,
  subject,
}: {
  rows: readonly IdentifiableImportPendingTransaction[]
  subject: string
}) {
  if (rows.length === 0) return null
  const label = `Rows waiting on “${subject}”`

  return (
    <Collapsible>
      <CollapsibleTrigger>
        <ChevronRightIcon aria-hidden="true" />
        {countOf(rows.length, "row")}, {span(rows)}
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <VirtualList
          items={rows}
          getKey={(row) => row.id}
          label={label}
          estimateSize={ROW_ESTIMATE}
          renderItem={(row) => <PendingRow row={row} />}
        />
      </CollapsiblePanel>
    </Collapsible>
  )
}
