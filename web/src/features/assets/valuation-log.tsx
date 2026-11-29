import { useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { isSameDay } from "date-fns"

import { Figure } from "@/components/figure"
import { DataTable, Stack } from "@/components/primitives"
import {
  formatDateStamp,
  formatDateTimeStamp,
  quotedFractionDigits,
} from "@/lib/format"

import type { Valuation } from "./api"
import { changeSince, VALUATION_ROWS_PER_FOLD } from "./valuation"

interface LogRow {
  valuation: Valuation
  stamp: string
  change: number | null
}

// Two valuations on one day are told apart by their time.
function stampOf(valuation: Valuation, all: readonly Valuation[]): string {
  const date = new Date(valuation.date * 1000)
  const sharesDay = all.some(
    (other) =>
      other.date !== valuation.date &&
      isSameDay(new Date(other.date * 1000), date)
  )
  return sharesDay
    ? formatDateTimeStamp(date, { year: "always" })
    : formatDateStamp(date, { year: "always" })
}

export function ValuationLog({
  valuations,
  currency,
  valueHeader,
  initialRows,
  onOpen,
}: {
  // Newest first.
  valuations: readonly Valuation[]
  currency: string
  valueHeader: string
  initialRows: number
  onOpen: (valuation: Valuation) => void
}) {
  const [shown, setShown] = useState(initialRows)
  const rows = valuations.slice(0, shown).map((valuation, index): LogRow => ({
    valuation,
    stamp: stampOf(valuation, valuations),
    change: changeSince(valuation, valuations[index + 1]),
  }))
  const remaining = valuations.length - rows.length

  return (
    <div data-slot="valuation-log">
      <Stack gap={2} align="start">
        <DataTable<LogRow>
          caption="Valuations, newest first"
          rows={rows}
          rowKey={(row) => String(row.valuation.date)}
          rowLabel={(row) => `Valuation from ${row.stamp}`}
          onRowActivate={(row) => {
            onOpen(row.valuation)
          }}
          columns={[
            {
              id: "date",
              header: "Valued on",
              rowHeader: true,
              cell: (row) => row.stamp,
            },
            {
              id: "value",
              header: valueHeader,
              numeric: true,
              cell: (row) => (
                <Figure
                  value={row.valuation.value}
                  currency={currency}
                  decimals={quotedFractionDigits(row.valuation.value)}
                />
              ),
            },
            {
              id: "change",
              header: "Change",
              numeric: true,
              cell: (row) => (
                <Figure
                  value={row.change}
                  kind="percent"
                  scale="ratio"
                  intent="gainLoss"
                  emptyLabel="No earlier valuation"
                />
              ),
            },
          ]}
        />
        {remaining > 0 ? (
          <Button
            onClick={() => {
              setShown(rows.length + VALUATION_ROWS_PER_FOLD)
            }}
          >
            Show {Math.min(VALUATION_ROWS_PER_FOLD, remaining)} more
          </Button>
        ) : null}
      </Stack>
    </div>
  )
}
