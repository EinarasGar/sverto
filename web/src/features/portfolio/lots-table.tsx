import type { ReactNode } from "react"
import { Button } from "@ui-sdk/react/button"

import { Figure } from "@/components/figure"
import type { ShellWidth } from "@/components/layout/breakpoints"
import {
  DataTable,
  Section,
  type DataTableColumn,
} from "@/components/primitives"
import type { PortfolioLot } from "@/features/portfolio/api"
import { formatDateStamp } from "@/lib/format"

import type { LotRow } from "./lots"
import { LOT_ROWS_DRAWN } from "./presentation"

type LotsTableRow = { kind: "lot"; row: LotRow } | { kind: "more" }

function lotColumn(
  id: string,
  header: string,
  showFrom: ShellWidth,
  cell: (lot: PortfolioLot) => ReactNode
): DataTableColumn<LotsTableRow> {
  return {
    id,
    header,
    numeric: true,
    showFrom,
    cell: (entry) => (entry.kind === "lot" ? cell(entry.row.lot) : null),
  }
}

export function LotsTable({
  rows,
  showAccount,
  showAll,
  onShowAll,
}: {
  rows: readonly LotRow[]
  showAccount: boolean
  showAll: boolean
  onShowAll: () => void
}) {
  const drawn = showAll ? rows : rows.slice(0, LOT_ROWS_DRAWN)
  const tableRows: LotsTableRow[] = [
    ...drawn.map((row): LotsTableRow => ({ kind: "lot", row })),
    ...(drawn.length < rows.length ? [{ kind: "more" } as const] : []),
  ]

  return (
    <div data-slot="lots">
      <Section title="Positions">
        <DataTable<LotsTableRow>
          caption="Positions"
          rows={tableRows}
          rowKey={(entry) => (entry.kind === "lot" ? entry.row.key : "more")}
          columns={[
            {
              id: "bought",
              header: "Bought",
              rowHeader: true,
              cell: (entry) =>
                entry.kind === "lot" ? (
                  formatDateStamp(entry.row.lot.addedAt, { year: "always" })
                ) : (
                  <Button onClick={onShowAll}>
                    Show {rows.length - drawn.length} more
                  </Button>
                ),
            },
            ...(showAccount
              ? [
                  {
                    id: "account",
                    header: "Account",
                    cell: (entry: LotsTableRow) =>
                      entry.kind === "lot" ? entry.row.accountLabel : null,
                  },
                ]
              : []),
            lotColumn("bought-units", "Units bought", "tight", (lot) => (
              <Figure value={lot.unitsAdded} kind="units" />
            )),
            lotColumn("left-units", "Units left", "stacked", (lot) => (
              <Figure value={lot.unitsRemaining} kind="units" />
            )),
            lotColumn("price", "Buy price", "tight", (lot) => (
              <Figure value={lot.addPrice} />
            )),
            lotColumn("cost", "Cost basis", "stacked", (lot) => (
              <Figure value={lot.totalCostBasis} />
            )),
            lotColumn("unrealised", "Unrealised gain", "tight", (lot) => (
              <Figure value={lot.unrealisedGains} intent="gainLoss" />
            )),
            lotColumn("realised", "Realised gain", "tight", (lot) => (
              <Figure value={lot.realisedGains} intent="gainLoss" />
            )),
            lotColumn("gain", "Total gain", "phone", (lot) => (
              <Figure value={lot.totalGains} intent="gainLoss" />
            )),
            lotColumn("return", "Return", "full", (lot) => (
              <Figure
                value={lot.returnRatio}
                kind="percent"
                scale="ratio"
                intent="gainLoss"
              />
            )),
            lotColumn("fees", "Fees", "full", (lot) => (
              <Figure value={lot.fees} />
            )),
          ]}
        />
      </Section>
    </div>
  )
}
