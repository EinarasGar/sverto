import { Fragment, useRef, type KeyboardEvent, type ReactNode } from "react"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { CheckIcon } from "lucide-react"

import {
  SHELL_WIDTHS,
  useShellWidth,
  type ShellWidth,
} from "@/components/layout/breakpoints"

import { fromNestedControl, rowActivation } from "./row-activation"

export interface DataTableColumn<Row> {
  id: string
  header: ReactNode
  cell: (row: Row) => ReactNode
  numeric?: boolean
  rowHeader?: boolean
  showFrom?: ShellWidth
  sorted?: "ascending" | "descending" | "none"
}

export interface DataTableSelection<Row> {
  isSelected: (row: Row) => boolean
  isSelectable?: (row: Row) => boolean
  onSelectedChange: (rows: readonly Row[], selected: boolean) => void
  rowLabel: (row: Row) => string
}

export interface DataTableProps<Row> {
  caption: string
  columns: readonly DataTableColumn<Row>[]
  rows: readonly Row[]
  rowKey: (row: Row) => string
  rowLabel?: (row: Row) => string | undefined
  onRowActivate?: (row: Row) => void
  canActivate?: (row: Row) => boolean
  // What a click anywhere on the row does, for a row whose first cell holds the link to the
  // same place. Pointer only: the keyboard and screen readers use that link.
  rowOpen?: (row: Row) => (() => void) | undefined
  onRowKeyDown?: (row: Row, event: KeyboardEvent<HTMLTableRowElement>) => void
  rowExpanded?: (row: Row) => boolean | undefined
  // A total row, drawn as shadcn's TableFooter.
  isSummary?: (row: Row) => boolean
  isDimmed?: (row: Row) => boolean
  currentRowKey?: string | null
  band?: (row: Row, previous: Row | undefined) => ReactNode | null
  childRows?: (row: Row) => readonly Row[] | undefined
  selection?: DataTableSelection<Row>
}

interface RowGroup<Row> {
  key: string
  label: ReactNode | null
  rows: Row[]
}

function bandedGroups<Row>(
  rows: readonly Row[],
  rowKey: (row: Row) => string,
  band: DataTableProps<Row>["band"]
): RowGroup<Row>[] {
  const groups: RowGroup<Row>[] = []
  rows.forEach((row, index) => {
    const label = band?.(row, rows[index - 1]) ?? null
    const current = groups.at(-1)
    if (current === undefined || label !== null) {
      groups.push({ key: rowKey(row), label, rows: [row] })
    } else {
      current.rows.push(row)
    }
  })
  return groups
}

function visibleAt(width: ShellWidth, from: ShellWidth = "phone"): boolean {
  return SHELL_WIDTHS.indexOf(width) >= SHELL_WIDTHS.indexOf(from)
}

export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  rowLabel,
  onRowActivate,
  canActivate,
  rowOpen,
  onRowKeyDown,
  rowExpanded,
  isSummary,
  isDimmed,
  currentRowKey,
  band,
  childRows,
  selection,
}: DataTableProps<Row>) {
  const width = useShellWidth()
  const shown = columns.filter((column) => visibleAt(width, column.showFrom))
  const span = shown.length + (selection === undefined ? 0 : 1)
  // Shift-click selects from the last row whose box was changed, in the order rows are drawn.
  const anchorKey = useRef<string | null>(null)

  const isSelectable = (row: Row) => selection?.isSelectable?.(row) !== false

  const toggle = (row: Row, selected: boolean) => {
    selection?.onSelectedChange([row], selected)
    anchorKey.current = rowKey(row)
  }

  const selectRange = (row: Row) => {
    if (selection === undefined) return
    const drawn = rows.flatMap((top) => [top, ...(childRows?.(top) ?? [])])
    const to = drawn.indexOf(row)
    const from = drawn.findIndex((item) => rowKey(item) === anchorKey.current)
    const range =
      from === -1 || to === -1
        ? [row]
        : drawn.slice(Math.min(from, to), Math.max(from, to) + 1)
    selection.onSelectedChange(
      range.filter(isSelectable),
      !selection.isSelected(row)
    )
    anchorKey.current = rowKey(row)
  }

  const renderRow = (row: Row, depth: 0 | 1) => {
    const key = rowKey(row)
    const activation =
      onRowActivate === undefined || canActivate?.(row) === false
        ? null
        : rowActivation<HTMLTableRowElement>(() => {
            onRowActivate(row)
          })
    const open = activation === null ? rowOpen?.(row) : undefined
    return (
      <tr
        key={key}
        data-slot="data-table-row"
        data-clickable={open === undefined ? undefined : ""}
        data-depth={depth === 0 ? undefined : depth}
        data-summary={isSummary?.(row) === true ? "" : undefined}
        data-dimmed={isDimmed?.(row) === true ? "" : undefined}
        data-current={key === currentRowKey ? "" : undefined}
        aria-current={key === currentRowKey ? "true" : undefined}
        aria-label={rowLabel?.(row)}
        aria-expanded={rowExpanded?.(row)}
        tabIndex={activation?.tabIndex}
        onMouseDown={(event) => {
          if (selection !== undefined && event.shiftKey) event.preventDefault()
        }}
        onClickCapture={(event) => {
          if (selection === undefined || !event.shiftKey) return
          if (!isSelectable(row)) return
          event.preventDefault()
          event.stopPropagation()
          selectRange(row)
        }}
        onClick={
          activation?.onClick ??
          (open === undefined
            ? undefined
            : (event) => {
                if (fromNestedControl(event.target)) return
                if (event.metaKey || event.ctrlKey || event.shiftKey) return
                if (window.getSelection()?.toString()) return
                open()
              })
        }
        onKeyDown={(event) => {
          activation?.onKeyDown(event)
          if (event.defaultPrevented || event.target !== event.currentTarget)
            return
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            const focusable = [
              ...(event.currentTarget
                .closest("table")
                ?.querySelectorAll<HTMLTableRowElement>(
                  'tr[data-slot="data-table-row"][tabindex]'
                ) ?? []),
            ]
            const next =
              focusable[
                focusable.indexOf(event.currentTarget) +
                  (event.key === "ArrowDown" ? 1 : -1)
              ]
            if (next !== undefined) {
              event.preventDefault()
              next.focus()
            }
            return
          }
          onRowKeyDown?.(row, event)
        }}
      >
        {selection === undefined ? null : (
          <td data-slot="data-table-select">
            {isSelectable(row) ? (
              <Checkbox
                aria-label={selection.rowLabel(row)}
                checked={selection.isSelected(row)}
                onCheckedChange={(checked) => {
                  toggle(row, checked === true)
                }}
              >
                <CheckboxIndicator>
                  <CheckIcon />
                </CheckboxIndicator>
              </Checkbox>
            ) : null}
          </td>
        )}
        {shown.map((column) => {
          const Cell = column.rowHeader === true ? "th" : "td"
          return (
            <Cell
              key={column.id}
              {...(column.rowHeader === true ? { scope: "row" } : {})}
              data-column={column.id}
              data-numeric={column.numeric === true ? "" : undefined}
            >
              {column.cell(row)}
            </Cell>
          )
        })}
      </tr>
    )
  }

  return (
    <div data-slot="data-table">
      <table>
        <caption data-slot="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {selection === undefined ? null : (
              // No "select all": a table shows only the rows loaded so far, so the
              // box would claim more than it selects.
              <td data-slot="data-table-select" />
            )}
            {shown.map((column) => (
              <th
                key={column.id}
                scope="col"
                data-column={column.id}
                data-numeric={column.numeric === true ? "" : undefined}
                aria-sort={column.sorted}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        {bandedGroups(rows, rowKey, band).map((group) => (
          <tbody key={group.key}>
            {group.label === null ? null : (
              <tr data-slot="data-table-band">
                <th scope="rowgroup" colSpan={span}>
                  {group.label}
                </th>
              </tr>
            )}
            {group.rows.map((row) => (
              <Fragment key={rowKey(row)}>
                {renderRow(row, 0)}
                {(childRows?.(row) ?? []).map((child) => renderRow(child, 1))}
              </Fragment>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}
