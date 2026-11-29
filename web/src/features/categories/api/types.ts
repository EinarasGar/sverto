import type { Category } from "@/lib/domain/refs"
import type { CategoryId, CategoryTypeId } from "@/lib/query"

export interface CategoryType {
  readonly id: CategoryTypeId
  readonly name: string
  readonly isGlobal: boolean
}

export interface CategoryTypeGroup {
  readonly type: CategoryType
  readonly categories: readonly Category[]
  readonly categoryCount: number
}

export interface CategoryCatalogue {
  readonly types: readonly CategoryType[]
  readonly groups: readonly CategoryTypeGroup[]
}

// Carried by an optimistically inserted row until the server assigns a real id. Never
// send it back to the API.
export const PENDING_CATEGORY_ID = -1

export function isEditableCategory(category: Category): boolean {
  return !category.isGlobal && !category.isSystem
}

export function isEditableCategoryType(type: CategoryType): boolean {
  return !type.isGlobal
}

function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name)
}

// `incoming` concatenates the global and user routes, hence the dedupe. Neither route
// returns a type without categories, so the type list comes from
// `GET /users/{id}/categories/types` too, or an empty type disappears from settings.
export function buildCategoryCatalogue(
  incoming: readonly Category[],
  types: readonly CategoryType[]
): CategoryCatalogue {
  const typeById = new Map<CategoryTypeId, CategoryType>()
  for (const type of types) typeById.set(type.id, type)

  const seen = new Set<CategoryId>()
  const byType = new Map<CategoryTypeId, Category[]>()
  for (const category of incoming) {
    if (category.id !== PENDING_CATEGORY_ID && seen.has(category.id)) continue

    seen.add(category.id)
    const bucket = byType.get(category.typeId)
    if (bucket === undefined) byType.set(category.typeId, [category])
    else bucket.push(category)

    if (!typeById.has(category.typeId)) {
      typeById.set(category.typeId, {
        id: category.typeId,
        name: "",
        isGlobal: category.isGlobal,
      })
    }
  }

  const orderedTypes = [...typeById.values()].sort(byName)
  const groups = orderedTypes.map((type): CategoryTypeGroup => {
    const members = (byType.get(type.id) ?? []).slice().sort(byName)
    return { type, categories: members, categoryCount: members.length }
  })

  return { types: orderedTypes, groups }
}
