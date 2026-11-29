import { useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip"
import { PlusIcon, XIcon } from "lucide-react"

import { useUserId } from "@/auth"
import { countOf } from "@/lib/format"
import type { Category } from "@/lib/domain/refs"
import {
  ConfirmDialog,
  PageHeader,
  Section,
  Stack,
  toast,
} from "@/components/primitives"
import type { CategoryType, CategoryTypeGroup } from "@/features/categories/api"
import {
  isEditableCategory,
  isEditableCategoryType,
  useCategoryCatalogue,
  useDeleteCategory,
  useDeleteCategoryType,
} from "@/features/categories/api"

import {
  CategoryDialog,
  CategoryTypeDialog,
  type CategoryDialogTarget,
} from "./category-dialogs"
import { CategoryIcon } from "./category-icon"
import { CustomAssetsBlock } from "./custom-assets"
import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"
import { useDialogTarget } from "./use-dialog-target"

const TYPES_DRAWN = 4

function typeName(type: CategoryType): string {
  return type.name === "" ? "Unnamed type" : type.name
}

function CategoryChip({
  category,
  onEdit,
  onDelete,
}: {
  category: Category
  onEdit: () => void
  onDelete: () => void
}) {
  if (!isEditableCategory(category)) {
    return (
      <li data-slot="badge" data-variant="outline">
        <CategoryIcon name={category.icon} />
        {category.name}
      </li>
    )
  }
  return (
    <li data-slot="badge" data-variant="secondary">
      <CategoryIcon name={category.icon} />
      <button
        type="button"
        data-slot="chip-action"
        aria-label={`Edit ${category.name}`}
        onClick={onEdit}
      >
        {category.name}
      </button>
      <button
        type="button"
        data-slot="chip-action"
        aria-label={`Delete ${category.name}`}
        onClick={onDelete}
      >
        <XIcon aria-hidden />
      </button>
    </li>
  )
}

function TypeCard({
  group,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onRenameType,
  onDeleteType,
}: {
  group: CategoryTypeGroup
  onAddCategory: () => void
  onEditCategory: (category: Category) => void
  onDeleteCategory: (category: Category) => void
  onRenameType: () => void
  onDeleteType: () => void
}) {
  const hasCategories = group.categoryCount > 0

  return (
    <Section
      title={
        <>
          {typeName(group.type)}
          <span data-slot="visually-hidden">, </span>
          <span data-slot="section-title-note">
            {countOf(group.categoryCount, "category", "categories")}
          </span>
        </>
      }
      actions={
        isEditableCategoryType(group.type) ? (
          <>
            <span data-slot="badge" data-variant="outline">
              Yours
            </span>
            <Button data-variant="ghost" data-size="sm" onClick={onRenameType}>
              Rename
              <span data-slot="visually-hidden"> {typeName(group.type)}</span>
            </Button>
            <Tooltip disabled={!hasCategories}>
              <TooltipTrigger
                render={
                  <Button
                    data-variant="destructive"
                    data-size="sm"
                    disabled={hasCategories}
                    focusableWhenDisabled
                    onClick={onDeleteType}
                  />
                }
              >
                Delete
                <span data-slot="visually-hidden"> {typeName(group.type)}</span>
              </TooltipTrigger>
              <TooltipContent>Delete its categories first.</TooltipContent>
            </Tooltip>
          </>
        ) : undefined
      }
    >
      <ul data-slot="category-chips">
        {group.categories.map((category) => (
          <CategoryChip
            key={category.id}
            category={category}
            onEdit={() => {
              onEditCategory(category)
            }}
            onDelete={() => {
              onDeleteCategory(category)
            }}
          />
        ))}
        <li>
          <button
            type="button"
            data-slot="badge"
            data-variant="outline"
            data-dashed
            onClick={onAddCategory}
          >
            <PlusIcon aria-hidden />
            Add
            <span data-slot="visually-hidden">
              {" "}
              a category to {typeName(group.type)}
            </span>
          </button>
        </li>
      </ul>
    </Section>
  )
}

function CategoryTypes() {
  const userId = useUserId()
  const catalogue = useCategoryCatalogue(userId)
  const deleteCategory = useDeleteCategory(userId)
  const deleteType = useDeleteCategoryType(userId)
  const typeDialog = useDialogTarget<CategoryType | null>()
  const categoryDialog = useDialogTarget<CategoryDialogTarget>()
  const pendingCategory = useDialogTarget<Category>()
  const pendingType = useDialogTarget<CategoryType>()
  const [expanded, setExpanded] = useState(false)

  // A type you made stays in view when the rest fold away, so adding one shows a result.
  const drawn = catalogue.groups.filter(
    (group, index) =>
      expanded || index < TYPES_DRAWN || isEditableCategoryType(group.type)
  )
  const folded = catalogue.groups.filter((group) => !drawn.includes(group))
  const categoryCount = catalogue.groups.reduce(
    (sum, group) => sum + group.categoryCount,
    0
  )

  return (
    <SettingsGroup
      title="Category types"
      note={`${countOf(catalogue.groups.length, "type")} · ${countOf(categoryCount, "category", "categories")}`}
      action={
        <Button
          data-size="sm"
          onClick={() => {
            typeDialog.show(null)
          }}
        >
          <PlusIcon aria-hidden />
          New type
        </Button>
      }
    >
      {drawn.map((group) => (
        <TypeCard
          key={group.type.id}
          group={group}
          onAddCategory={() => {
            categoryDialog.show({ category: null, typeId: group.type.id })
          }}
          onEditCategory={(category) => {
            categoryDialog.show({ category, typeId: category.typeId })
          }}
          onDeleteCategory={pendingCategory.show}
          onRenameType={() => {
            typeDialog.show(group.type)
          }}
          onDeleteType={() => {
            pendingType.show(group.type)
          }}
        />
      ))}
      {folded.length === 0 ? null : (
        <div data-slot="item" data-variant="outline">
          <div data-slot="item-content">
            <div data-slot="item-title">+{folded.length} more</div>
            <p data-slot="item-description">
              {folded.map((group) => typeName(group.type)).join(" · ")}
            </p>
          </div>
          <div data-slot="item-actions">
            <Button
              data-variant="ghost"
              data-size="sm"
              onClick={() => {
                setExpanded(true)
              }}
            >
              Show all
              <span data-slot="visually-hidden"> category types</span>
            </Button>
          </div>
        </div>
      )}

      {categoryDialog.target === null ? null : (
        <CategoryDialog
          key={categoryDialog.version}
          open={categoryDialog.open}
          onOpenChange={categoryDialog.setOpen}
          target={categoryDialog.target}
          types={catalogue.types}
        />
      )}
      <ConfirmDialog
        open={pendingCategory.open}
        onOpenChange={pendingCategory.setOpen}
        title={`Delete ${pendingCategory.target?.name ?? ""}?`}
        description="Its transactions become uncategorised. This cannot be undone."
        confirmLabel="Delete category"
        onConfirm={() => {
          const target = pendingCategory.target
          if (target === null) return undefined
          return deleteCategory
            .mutateAsync({ categoryId: target.id })
            .then(() => {
              toast.add({ type: "success", title: `${target.name} deleted` })
            })
            .catch(() => undefined)
        }}
      />
      <ConfirmDialog
        open={pendingType.open}
        onOpenChange={pendingType.setOpen}
        title={`Delete ${pendingType.target === null ? "" : typeName(pendingType.target)}?`}
        description="This cannot be undone."
        confirmLabel="Delete type"
        onConfirm={() => {
          const target = pendingType.target
          if (target === null) return undefined
          return deleteType
            .mutateAsync({ typeId: target.id })
            .then(() => {
              toast.add({
                type: "success",
                title: `${typeName(target)} deleted`,
              })
            })
            .catch(() => undefined)
        }}
      />
      {typeDialog.version === 0 ? null : (
        <CategoryTypeDialog
          key={typeDialog.version}
          open={typeDialog.open}
          onOpenChange={typeDialog.setOpen}
          type={typeDialog.target}
        />
      )}
    </SettingsGroup>
  )
}

export function CategoriesSection() {
  return (
    <Stack gap={8}>
      <PageHeader
        title="Categories & assets"
        description="Types hold categories. The ones Sverto provides are fixed; anything you add is marked Yours and can be renamed or deleted."
      />
      <SettingsBoundary
        loading="Loading categories"
        failed="Categories could not be loaded"
        headingLevel={2}
      >
        <CategoryTypes />
      </SettingsBoundary>
      <CustomAssetsBlock />
    </Stack>
  )
}
