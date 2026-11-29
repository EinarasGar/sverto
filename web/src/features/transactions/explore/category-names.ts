import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { categoriesQueryOptions } from "@/features/categories/api"
import type { CategoryId, UserId } from "@/lib/query"

export type CategoryNames = (categoryId: CategoryId) => string | undefined

// The catalogue, not a page's lookup table: those are sometimes empty and never see a rename.
// Read without suspense so a reference-data outage costs names, not rows.
export function useCategoryNames(userId: UserId): CategoryNames {
  const categories = useQuery(categoriesQueryOptions(userId))
  const data = categories.data

  return useMemo(() => {
    const names = new Map<CategoryId, string>()
    for (const category of data ?? []) names.set(category.id, category.name)
    return (categoryId: CategoryId) => names.get(categoryId)
  }, [data])
}
