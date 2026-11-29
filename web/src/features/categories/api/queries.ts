import { useSuspenseQueries } from "@tanstack/react-query"
import { useMemo } from "react"

import type { CategoryMetadataLookupTables } from "@/api"
import { CategoriesApiFactory, UserCategoriesApiFactory } from "@/api"
import { api } from "@/lib/api"
import type { Category } from "@/lib/domain/refs"
import { toCategory } from "@/lib/domain/refs"
import type { UserId } from "@/lib/query"
import { apiQueryOptions, queryKeys, STALE_TIMES } from "@/lib/query"

import type { CategoryCatalogue, CategoryType } from "./types"
import { buildCategoryCatalogue } from "./types"

const CATEGORY_SWEEP_PAGE_SIZE = 100

const MAX_CATEGORY_SWEEP_PAGES = 50

function toCategoryTypes(lookup: CategoryMetadataLookupTables): CategoryType[] {
  return lookup.category_types.map((type) => ({
    id: type.id,
    name: type.name,
    isGlobal: type.is_global,
  }))
}

// `GET /api/categories` is global-only and paged with no all-in-one variant.
// `total_results` is the stop condition; the page cap guards against a wrong total.
async function sweepGlobalCategories(signal: AbortSignal): Promise<Category[]> {
  const collected: Category[] = []
  let start = 0

  for (let page = 0; page < MAX_CATEGORY_SWEEP_PAGES; page += 1) {
    const response = await api(CategoriesApiFactory).searchCategories(
      CATEGORY_SWEEP_PAGE_SIZE,
      start,
      undefined,
      undefined,
      { signal }
    )
    const { results, total_results: total } = response.data
    collected.push(...results.map(toCategory))
    start += results.length
    if (results.length === 0 || start >= total) break
  }

  return collected
}

async function fetchUserCategories(
  userId: UserId,
  signal: AbortSignal
): Promise<Category[]> {
  const response = await api(UserCategoriesApiFactory).getCategories(userId, {
    signal,
  })
  return response.data.categories.map(toCategory)
}

// The two category routes return disjoint sets (globals, then the user's own), so the
// catalogue is only complete when both are fetched and merged.
export function categoriesQueryOptions(userId: UserId) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).categories.all(),
    staleTime: STALE_TIMES.reference,
    fetch: async ({ signal }): Promise<Category[]> => {
      const [global, custom] = await Promise.all([
        sweepGlobalCategories(signal),
        fetchUserCategories(userId, signal),
      ])
      return [...global, ...custom]
    },
    meta: { errorContext: "Categories could not be loaded" },
  })
}

export function categoryTypesQueryOptions(userId: UserId) {
  return apiQueryOptions({
    queryKey: queryKeys.user(userId).categories.types(),
    staleTime: STALE_TIMES.reference,
    fetch: async ({ signal }): Promise<CategoryType[]> => {
      const response = await api(UserCategoriesApiFactory).getUserCategoryTypes(
        userId,
        { signal }
      )
      return toCategoryTypes(response.data)
    },
    meta: { errorContext: "Category types could not be loaded" },
  })
}

export function useCategoryCatalogue(userId: UserId): CategoryCatalogue {
  const [categories, types] = useSuspenseQueries({
    queries: [
      categoriesQueryOptions(userId),
      categoryTypesQueryOptions(userId),
    ],
  })

  return useMemo(
    () => buildCategoryCatalogue(categories.data, types.data),
    [categories.data, types.data]
  )
}
