import { LayersIcon } from "lucide-react"

import { CategoryIcon } from "@/features/settings/category-icon"

import type { LedgerRow } from "../api"
import { isGroupRow } from "../api"
import { TYPE_ICONS } from "./type-icons"

// A row shows its category's icon; one with no category shows what kind of row it is.
export function RowIcon({ row }: { row: LedgerRow }) {
  const Fallback = isGroupRow(row) ? LayersIcon : TYPE_ICONS[row.type]
  return (
    <span data-slot="row-icon">
      {row.category === null ? (
        <Fallback aria-hidden="true" />
      ) : (
        <CategoryIcon name={row.category.icon} />
      )}
    </span>
  )
}
