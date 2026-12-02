import type { ReactNode } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/react/meter"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
} from "lucide-react"

import { useBaseCurrency } from "@/auth"
import { Figure } from "@/components/figure"
import { useShellWidth } from "@/components/layout/breakpoints"
import {
  DataTable,
  Section,
  Stack,
  type DataTableColumn,
  type DataTableProps,
} from "@/components/primitives"
import { PROPERTY_KIND_LABELS } from "@/features/properties/presentation"

import type {
  HoldingAccountRow,
  HoldingsSummary,
  LiabilityRow,
  PortfolioHoldingRow,
} from "./holdings"
import { hasLifetimeGain, printedMoney } from "./holdings"
import {
  holdingGain,
  holdingReturn,
  shareOf,
  sortHoldings,
  type HoldingsSort,
  type HoldingsSortKey,
} from "./holdings-view"

type PositionRow =
  | { kind: "holding"; key: string; holding: PortfolioHoldingRow }
  | {
      kind: "account"
      key: string
      holding: PortfolioHoldingRow
      account: HoldingAccountRow
    }
  | { kind: "total"; key: string }

type LiabilitiesTableRow =
  { kind: "liability"; row: LiabilityRow } | { kind: "total" }

// A total under a single row would only repeat it, unless the filter leaves that row out.
function withTotal<Row>(
  rows: readonly Row[],
  total: Row,
  anyHidden: boolean
): Row[] {
  return rows.length > 1 || anyHidden ? [...rows, total] : [...rows]
}

function anyHidden(rows: readonly { hidden: boolean }[]): boolean {
  return rows.some((row) => row.hidden)
}

function positionRows(holdings: readonly PortfolioHoldingRow[]): PositionRow[] {
  return withTotal<PositionRow>(
    holdings.map((holding) => ({
      kind: "holding",
      key: holding.key,
      holding,
    })),
    { kind: "total", key: "total" },
    anyHidden(holdings)
  )
}

function useOpeners() {
  const navigate = useNavigate()
  return {
    asset: (assetId: number) => () => {
      void navigate({
        to: "/portfolio/$assetId",
        params: { assetId: String(assetId) },
      })
    },
    account: (accountId: string) => () => {
      void navigate({ to: "/accounts/$accountId", params: { accountId } })
    },
    property: (propertyId: string) => () => {
      void navigate({ to: "/properties/$propertyId", params: { propertyId } })
    },
  }
}

type Openers = ReturnType<typeof useOpeners>

function openHolding(openers: Openers, holding: PortfolioHoldingRow) {
  return holding.property === null
    ? openers.asset(holding.assetId)
    : openers.property(holding.property.propertyId)
}

// A click on a holding opens its page; its chevron opens the accounts that hold it.
function positionRowProps(
  expanded: ReadonlySet<string>,
  openers: Openers
): Pick<
  DataTableProps<PositionRow>,
  "isSummary" | "isDimmed" | "rowOpen" | "childRows"
> {
  return {
    isSummary: (row) => row.kind === "total",
    isDimmed: (row) => {
      if (row.kind === "holding") return row.holding.hidden
      return row.kind === "account" && row.account.hidden
    },
    rowOpen: (row) => {
      if (row.kind === "holding") return openHolding(openers, row.holding)
      return row.kind === "account"
        ? openers.account(row.account.accountId)
        : undefined
    },
    childRows: (row) =>
      row.kind === "holding" && expanded.has(row.key)
        ? row.holding.accounts.map((account): PositionRow => ({
            kind: "account",
            key: account.key,
            holding: row.holding,
            account,
          }))
        : undefined,
  }
}

function sumValues(holdings: readonly PortfolioHoldingRow[]): number {
  return holdings.reduce(
    (total, holding) =>
      holding.hidden ? total : total + printedMoney(holding.value ?? 0),
    0
  )
}

// A row split across shown and hidden accounts names what the filter leaves out.
function HoldingValue({ holding }: { holding: PortfolioHoldingRow }) {
  const figure = <Figure value={holding.value} emptyLabel={NO_RATE} />
  if (holding.hiddenValue === 0) return figure
  return (
    <Stack gap={0} align="end">
      {figure}
      <span data-slot="cell-note">
        <Figure value={holding.hiddenValue} sign="always" /> hidden
      </span>
    </Stack>
  )
}

function AssetName({ holding }: { holding: PortfolioHoldingRow }) {
  const property = holding.property
  return (
    <Stack gap={0}>
      {property === null ? (
        <Link
          to="/portfolio/$assetId"
          params={{ assetId: String(holding.assetId) }}
        >
          {holding.label}
        </Link>
      ) : (
        <Link
          to="/properties/$propertyId"
          params={{ propertyId: property.propertyId }}
        >
          {holding.label}
        </Link>
      )}
      {property === null ? (
        holding.subLabel === null ? null : (
          <span data-slot="cell-note">{holding.subLabel}</span>
        )
      ) : (
        <span data-slot="cell-note">{PROPERTY_KIND_LABELS[property.kind]}</span>
      )}
    </Stack>
  )
}

function nameCell(
  expanded: ReadonlySet<string>,
  onToggle: (key: string) => void
): (row: PositionRow) => ReactNode {
  return (row) => positionName(row, expanded, onToggle)
}

function positionName(
  row: PositionRow,
  expanded: ReadonlySet<string>,
  onToggle: (key: string) => void
): ReactNode {
  switch (row.kind) {
    case "holding":
      return (
        <div data-slot="expander-cell">
          <button
            type="button"
            data-slot="row-expander"
            aria-expanded={expanded.has(row.key)}
            aria-label={`Accounts holding ${row.holding.label}`}
            onClick={() => {
              onToggle(row.key)
            }}
          >
            <ChevronRightIcon />
          </button>
          <AssetName holding={row.holding} />
        </div>
      )
    case "account":
      return (
        <Link
          to="/accounts/$accountId"
          params={{ accountId: row.account.accountId }}
        >
          {row.account.label}
        </Link>
      )
    case "total":
      return "Total"
  }
}

const NO_RATE = "No exchange rate"

function unitsFigure(
  holding: PortfolioHoldingRow,
  units: number | null
): ReactNode {
  if (units === null) return null
  const currency = holding.isCash ? (holding.asset?.ticker ?? null) : null
  return currency === null ? (
    <Figure value={units} kind="units" />
  ) : (
    <Figure value={units} currency={currency} />
  )
}

function ShareCell({ share, label }: { share: number | null; label: string }) {
  if (share === null) return null
  const percent = share * 100
  return (
    <div data-slot="share-cell">
      <Figure value={percent} kind="percent" decimals={1} />
      <Meter value={percent} aria-label={`${label}, share of holdings`}>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </div>
  )
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string
  sortKey: HoldingsSortKey
  sort: HoldingsSort
  onSort: (key: HoldingsSortKey) => void
}) {
  const active = sort.key === sortKey
  const Icon = !active
    ? ArrowUpDownIcon
    : sort.direction === "asc"
      ? ArrowUpIcon
      : ArrowDownIcon
  return (
    <button
      type="button"
      data-slot="table-sort"
      onClick={() => {
        onSort(sortKey)
      }}
    >
      {label}
      <Icon />
    </button>
  )
}

function sortedState(
  sort: HoldingsSort,
  key: HoldingsSortKey
): "ascending" | "descending" | "none" {
  if (sort.key !== key) return "none"
  return sort.direction === "asc" ? "ascending" : "descending"
}

function shareColumn<Row>(
  share: (row: Row) => { value: number | null; label: string } | null,
  total: number
): DataTableColumn<Row> {
  return {
    id: "share",
    header: "% of holdings",
    numeric: true,
    showFrom: "tight",
    cell: (row) => {
      const entry = share(row)
      return entry === null ? null : (
        <ShareCell share={shareOf(entry.value, total)} label={entry.label} />
      )
    },
  }
}

function positionShare(
  section: string,
  sectionTotal: number
): (row: PositionRow) => { value: number | null; label: string } | null {
  return (row) => {
    if (row.kind === "holding") {
      return row.holding.hidden
        ? null
        : { value: row.holding.value, label: row.holding.label }
    }
    return row.kind === "total" ? { value: sectionTotal, label: section } : null
  }
}

function InvestmentsTable({
  holdings,
  holdingsTotal,
  totalGains,
  sort,
  onSort,
  expanded,
  onToggle,
}: {
  holdings: readonly PortfolioHoldingRow[]
  holdingsTotal: number
  totalGains: number | null
  sort: HoldingsSort
  onSort: (key: HoldingsSortKey) => void
  expanded: ReadonlySet<string>
  onToggle: (key: string) => void
}) {
  const openers = useOpeners()
  const total = sumValues(holdings)
  const sortable = (label: string, key: HoldingsSortKey) => ({
    header: (
      <SortHeader label={label} sortKey={key} sort={sort} onSort={onSort} />
    ),
    sorted: sortedState(sort, key),
  })

  const columns: DataTableColumn<PositionRow>[] = [
    {
      id: "asset",
      ...sortable("Asset", "asset"),
      rowHeader: true,
      cell: nameCell(expanded, onToggle),
    },
    {
      id: "units",
      header: "Units",
      numeric: true,
      showFrom: "tight",
      cell: (row) => {
        if (row.kind === "holding") {
          return unitsFigure(row.holding, row.holding.units)
        }
        return row.kind === "account"
          ? unitsFigure(row.holding, row.account.units)
          : null
      },
    },
    {
      id: "value",
      ...sortable("Value", "value"),
      numeric: true,
      cell: (row) => {
        switch (row.kind) {
          case "holding":
            return <HoldingValue holding={row.holding} />
          case "account":
            return <Figure value={row.account.value} emptyLabel={NO_RATE} />
          case "total":
            return <Figure value={total} />
        }
      },
    },
    shareColumn(positionShare("Investments", total), holdingsTotal),
    {
      id: "gain",
      ...sortable("Total gain", "gain"),
      numeric: true,
      showFrom: "stacked",
      cell: (row) => {
        switch (row.kind) {
          case "holding":
            return <Figure value={holdingGain(row.holding)} intent="gainLoss" />
          case "account":
            return hasLifetimeGain(row.holding) ? (
              <Figure
                value={row.account.position?.totalGains ?? null}
                intent="gainLoss"
              />
            ) : null
          case "total":
            return <Figure value={totalGains} intent="gainLoss" />
        }
      },
    },
    {
      id: "return",
      ...sortable("Return", "return"),
      numeric: true,
      showFrom: "full",
      cell: (row) =>
        row.kind === "holding" ? (
          <Figure
            value={holdingReturn(row.holding)}
            kind="percent"
            scale="ratio"
            intent="gainLoss"
          />
        ) : null,
    },
  ]

  return (
    <div data-slot="holdings">
      <Section title="Investments">
        <DataTable<PositionRow>
          caption="Investments"
          rows={positionRows(sortHoldings(holdings, sort))}
          rowKey={(row) => row.key}
          columns={columns}
          {...positionRowProps(expanded, openers)}
        />
      </Section>
    </div>
  )
}

function CashTable({
  holdings,
  holdingsTotal,
  expanded,
  onToggle,
}: {
  holdings: readonly PortfolioHoldingRow[]
  holdingsTotal: number
  expanded: ReadonlySet<string>
  onToggle: (key: string) => void
}) {
  const baseCurrency = useBaseCurrency()
  const openers = useOpeners()
  const total = sumValues(holdings)

  const columns: DataTableColumn<PositionRow>[] = [
    {
      id: "currency",
      header: "Currency",
      rowHeader: true,
      cell: nameCell(expanded, onToggle),
    },
    {
      id: "balance",
      header: "Balance",
      numeric: true,
      showFrom: "stacked",
      cell: (row) => {
        if (row.kind === "holding") {
          return unitsFigure(row.holding, row.holding.units)
        }
        return row.kind === "account"
          ? unitsFigure(row.holding, row.account.units)
          : null
      },
    },
    {
      id: "value",
      header: `Value in ${baseCurrency}`,
      numeric: true,
      cell: (row) => {
        switch (row.kind) {
          case "holding":
            return <HoldingValue holding={row.holding} />
          case "account":
            return <Figure value={row.account.value} emptyLabel={NO_RATE} />
          case "total":
            return <Figure value={total} />
        }
      },
    },
    shareColumn(positionShare("Cash", total), holdingsTotal),
  ]

  return (
    <div data-slot="holdings">
      <Section title="Cash">
        <DataTable<PositionRow>
          caption="Cash"
          rows={positionRows(holdings)}
          rowKey={(row) => row.key}
          columns={columns}
          {...positionRowProps(expanded, openers)}
        />
      </Section>
    </div>
  )
}

type PropertyTableRow = PortfolioHoldingRow | "total"

function PropertyTable({
  holdings,
  holdingsTotal,
}: {
  holdings: readonly PortfolioHoldingRow[]
  holdingsTotal: number
}) {
  const sum = (pick: (holding: PortfolioHoldingRow) => number) =>
    holdings.reduce(
      (total, holding) =>
        holding.hidden ? total : total + printedMoney(pick(holding)),
      0
    )
  const equity = sumValues(holdings)
  const openers = useOpeners()

  const columns: DataTableColumn<PropertyTableRow>[] = [
    {
      id: "property",
      header: "Property",
      rowHeader: true,
      cell: (row) => (row === "total" ? "Total" : <AssetName holding={row} />),
    },
    {
      id: "value",
      header: "Value",
      numeric: true,
      showFrom: "stacked",
      cell: (row) => (
        <Figure
          value={
            row === "total"
              ? sum((holding) => holding.property?.assetValue ?? 0)
              : (row.property?.assetValue ?? null)
          }
        />
      ),
    },
    {
      id: "loan",
      header: "Loan",
      numeric: true,
      showFrom: "stacked",
      cell: (row) => (
        <Figure
          value={
            row === "total"
              ? sum((holding) => Math.abs(holding.property?.loanBalance ?? 0))
              : Math.abs(row.property?.loanBalance ?? 0)
          }
        />
      ),
    },
    {
      id: "equity",
      header: "Equity",
      numeric: true,
      cell: (row) => (
        <Figure
          value={row === "total" ? equity : row.value}
          emptyLabel={NO_RATE}
        />
      ),
    },
    shareColumn((row) => {
      if (row === "total") return { value: equity, label: "Property" }
      return row.hidden ? null : { value: row.value, label: row.label }
    }, holdingsTotal),
  ]

  return (
    <div data-slot="holdings">
      <Section title="Property">
        <DataTable<PropertyTableRow>
          caption="Property"
          rows={withTotal<PropertyTableRow>(
            holdings,
            "total",
            anyHidden(holdings)
          )}
          rowKey={(row) => (row === "total" ? "total" : row.key)}
          isSummary={(row) => row === "total"}
          isDimmed={(row) => row !== "total" && row.hidden}
          rowOpen={(row) =>
            row === "total" ? undefined : openHolding(openers, row)
          }
          columns={columns}
        />
      </Section>
    </div>
  )
}

// A phone shows the one flat list the mobile apps show.
function HoldingsList({ summary }: { summary: HoldingsSummary }) {
  type ListRow = PortfolioHoldingRow | "total"
  const openers = useOpeners()
  return (
    <div data-slot="holdings">
      <Section title="Holdings">
        <DataTable<ListRow>
          caption="Holdings"
          rows={withTotal<ListRow>(
            summary.rows,
            "total",
            anyHidden(summary.rows)
          )}
          rowKey={(row) => (row === "total" ? "total" : row.key)}
          isSummary={(row) => row === "total"}
          isDimmed={(row) => row !== "total" && row.hidden}
          rowOpen={(row) =>
            row === "total" ? undefined : openHolding(openers, row)
          }
          columns={[
            {
              id: "asset",
              header: "Asset",
              rowHeader: true,
              cell: (row) =>
                row === "total" ? "Total" : <AssetName holding={row} />,
            },
            {
              id: "value",
              header: "Value",
              numeric: true,
              cell: (row) =>
                row === "total" ? (
                  <Figure value={summary.holdingsTotal} />
                ) : (
                  <HoldingValue holding={row} />
                ),
            },
          ]}
        />
      </Section>
    </div>
  )
}

// Investments, cash and property each get the columns that mean something for them.
export function HoldingsTables({
  summary,
  sort,
  onSort,
  expanded,
  onToggle,
}: {
  summary: HoldingsSummary
  sort: HoldingsSort
  onSort: (key: HoldingsSortKey) => void
  expanded: ReadonlySet<string>
  onToggle: (key: string) => void
}) {
  const width = useShellWidth()
  if (summary.rows.length === 0) return null
  if (width === "phone") return <HoldingsList summary={summary} />

  const properties = summary.rows.filter((row) => row.property !== null)
  const cash = summary.rows.filter((row) => row.isCash)
  const investments = summary.rows.filter(
    (row) => !row.isCash && row.property === null
  )
  const holdingsTotal = summary.holdingsTotal

  return (
    <>
      {investments.length === 0 ? null : (
        <InvestmentsTable
          holdings={investments}
          holdingsTotal={holdingsTotal}
          totalGains={summary.totalGains}
          sort={sort}
          onSort={onSort}
          expanded={expanded}
          onToggle={onToggle}
        />
      )}
      {cash.length === 0 ? null : (
        <CashTable
          holdings={cash}
          holdingsTotal={holdingsTotal}
          expanded={expanded}
          onToggle={onToggle}
        />
      )}
      {properties.length === 0 ? null : (
        <PropertyTable holdings={properties} holdingsTotal={holdingsTotal} />
      )}
    </>
  )
}

export function LiabilitiesTable({
  rows,
  total,
}: {
  rows: readonly LiabilityRow[]
  total: number
}) {
  const openers = useOpeners()
  const tableRows = withTotal<LiabilitiesTableRow>(
    rows.map((row) => ({ kind: "liability", row })),
    { kind: "total" },
    anyHidden(rows)
  )

  return (
    <div data-slot="liabilities">
      <Section title="Liabilities">
        <DataTable<LiabilitiesTableRow>
          caption="Liabilities"
          rows={tableRows}
          rowKey={(entry) => (entry.kind === "total" ? "total" : entry.row.key)}
          isSummary={(entry) => entry.kind === "total"}
          isDimmed={(entry) => entry.kind === "liability" && entry.row.hidden}
          rowOpen={(entry) =>
            entry.kind === "total"
              ? undefined
              : openers.account(entry.row.accountId)
          }
          columns={[
            {
              id: "account",
              header: "Account",
              rowHeader: true,
              cell: (entry) =>
                entry.kind === "total" ? (
                  "Total"
                ) : (
                  <Link
                    to="/accounts/$accountId"
                    params={{ accountId: entry.row.accountId }}
                  >
                    {entry.row.label}
                  </Link>
                ),
            },
            {
              id: "type",
              header: "Type",
              showFrom: "stacked",
              cell: (entry) =>
                entry.kind === "total" ? null : entry.row.typeLabel,
            },
            {
              id: "balance",
              header: "Balance",
              numeric: true,
              cell: (entry) => (
                <Figure
                  value={entry.kind === "total" ? total : entry.row.value}
                />
              ),
            },
          ]}
        />
      </Section>
    </div>
  )
}
