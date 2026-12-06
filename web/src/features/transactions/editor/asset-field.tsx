import { useMemo } from "react"

import type { AssetListing, AssetRef } from "@/lib/domain/refs"
import { useAssetSearch } from "@/features/assets/api"

import { ASSET_EMPTY, ASSET_PLACEHOLDER } from "./copy"
import type { FieldOption } from "./fields"
import { SelectField } from "./fields"
import { assetOption } from "./references"

export function AssetSearchField({
  label,
  value,
  onChange,
  known,
  errors,
  onResolved,
}: {
  label: string
  value: number | null
  onChange: (assetId: number | null) => void
  known: readonly AssetRef[]
  errors?: readonly string[]
  onResolved: (asset: AssetRef) => void
}) {
  const search = useAssetSearch()

  const byId = useMemo(() => {
    const assets = new Map<number, AssetRef & Partial<AssetListing>>()
    for (const asset of known) assets.set(asset.assetId, asset)
    for (const asset of search.assets) assets.set(asset.assetId, asset)
    return assets
  }, [known, search.assets])

  // A saved transaction can name an asset the search never returned; the picker must
  // still hold it or the field reads as unset. It goes last so Enter takes the first match.
  const options = useMemo<FieldOption[]>(() => {
    const current = value === null ? undefined : byId.get(value)
    const shown =
      search.query.trim() === ""
        ? [...byId.values()]
        : [
            ...search.assets.filter((asset) => asset.assetId !== value),
            ...(current === undefined ? [] : [current]),
          ]
    return shown.map(assetOption)
  }, [byId, search.assets, search.query, value])

  return (
    <SelectField
      label={label}
      {...(errors === undefined ? {} : { errors })}
      placeholder={ASSET_PLACEHOLDER}
      emptyLabel={ASSET_EMPTY}
      value={value === null ? "" : String(value)}
      options={options}
      search={{
        query: search.query,
        onQueryChange: search.setQuery,
        pending: search.pending,
        hasMore: search.hasMore,
        onLoadMore: search.loadMore,
        total: search.total,
      }}
      onChange={(next) => {
        if (next === "") {
          onChange(null)
          return
        }
        const assetId = Number(next)
        onChange(assetId)
        const resolved = byId.get(assetId)
        if (resolved !== undefined) onResolved(resolved)
      }}
    />
  )
}
