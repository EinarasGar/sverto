import type { ImportBankAccountSource } from "@/api"
import {
  DataTable,
  Section,
  type DataTableColumn,
} from "@/components/primitives"
import { formatCount, formatDateTimeStamp } from "@/lib/format"

import { bankSourceLabel } from "./bank-source"

export function ImportBankSources({
  sources,
}: {
  sources: readonly ImportBankAccountSource[]
}) {
  if (sources.length === 0) return null

  const columns: DataTableColumn<ImportBankAccountSource>[] = [
    {
      id: "account",
      header: "Account",
      rowHeader: true,
      cell: (source) => bankSourceLabel(source).title,
    },
    {
      id: "details",
      header: "Details",
      showFrom: "stacked",
      cell: (source) => bankSourceLabel(source).meta,
    },
    {
      id: "added",
      header: "Added",
      showFrom: "stacked",
      cell: (source) => formatDateTimeStamp(source.created_at),
    },
  ]
  if (sources.some((source) => source.recorded_transactions > 0)) {
    columns.push({
      id: "transactions",
      header: "Transactions",
      numeric: true,
      cell: (source) => formatCount(source.recorded_transactions),
    })
  }

  return (
    <Section title="Bank accounts">
      <DataTable<ImportBankAccountSource>
        caption="Bank accounts"
        rows={sources}
        rowKey={(source) => source.id}
        columns={columns}
      />
    </Section>
  )
}
