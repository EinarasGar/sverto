import { useId, useRef, useState, type MouseEvent } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"

import { useUserId } from "@/auth"
import type { Category } from "@/lib/domain/refs"
import { EntityPicker, Row, Stack, toast } from "@/components/primitives"
import type { CategoryType } from "@/features/categories/api"
import {
  categoryFormSchema,
  categoryTypeFormSchema,
  useCreateCategory,
  useCreateCategoryType,
  useUpdateCategory,
  useUpdateCategoryType,
} from "@/features/categories/api"

import {
  focusFirstInvalid,
  serverIssues,
  zodIssues,
  type FieldIssues,
} from "./form-issues"
import { IconPicker } from "./icon-picker"
import { IssueText } from "./issue-text"

export interface CategoryDialogTarget {
  readonly category: Category | null
  readonly typeId: number | null
}

function CategoryForm({
  target,
  types,
  pending,
  onSave,
}: {
  target: CategoryDialogTarget
  types: readonly CategoryType[]
  pending: boolean
  onSave: (body: {
    category: string
    icon: string
    category_type_id: number
  }) => Promise<unknown>
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const iconLabelId = useId()
  const { category } = target
  const [name, setName] = useState(category?.name ?? "")
  const [icon, setIcon] = useState(category?.icon ?? "circle")
  const [typeId, setTypeId] = useState<string | null>(() => {
    const initial = category?.typeId ?? target.typeId
    return initial === null ? null : String(initial)
  })
  const [issues, setIssues] = useState<FieldIssues>({})

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const parsed = categoryFormSchema.safeParse({
      category: name,
      icon,
      category_type_id: Number(typeId),
    })
    if (!parsed.success) {
      setIssues(zodIssues(parsed.error))
      focusFirstInvalid(formRef.current)
      return undefined
    }
    setIssues({})
    return onSave(parsed.data).catch((error: unknown) => {
      setIssues(serverIssues(error))
      focusFirstInvalid(formRef.current)
    })
  }

  return (
    <Stack
      render={
        <form
          ref={formRef}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
          }}
        />
      }
    >
      <Field invalid={issues.category !== undefined} disabled={pending}>
        <FieldLabel>Name</FieldLabel>
        <Input value={name} onValueChange={setName} />
        <IssueText message={issues.category} />
      </Field>
      <Field invalid={issues.icon !== undefined} disabled={pending}>
        <FieldLabel id={iconLabelId}>Icon</FieldLabel>
        <IconPicker
          value={icon}
          onValueChange={setIcon}
          labelledBy={iconLabelId}
          invalid={issues.icon !== undefined}
          disabled={pending}
        />
        <IssueText message={issues.icon} />
      </Field>
      <Field invalid={issues.category_type_id !== undefined} disabled={pending}>
        <FieldLabel>Type</FieldLabel>
        <EntityPicker
          value={typeId}
          onValueChange={setTypeId}
          options={types.map((type) => ({
            value: String(type.id),
            label: type.name === "" ? "Unnamed type" : type.name,
          }))}
          placeholder="Search types"
          invalid={issues.category_type_id !== undefined}
          disabled={pending}
        />
        <IssueText message={issues.category_type_id} />
      </Field>
      <Row justify="end" wrap>
        <DialogClose disabled={pending}>Cancel</DialogClose>
        <Button type="submit" data-variant="solid" onClick={submit}>
          {category === null ? "Add category" : "Save changes"}
        </Button>
      </Row>
    </Stack>
  )
}

export function CategoryDialog({
  open,
  onOpenChange,
  target,
  types,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: CategoryDialogTarget
  types: readonly CategoryType[]
}) {
  const userId = useUserId()
  const create = useCreateCategory(userId)
  const update = useUpdateCategory(userId)
  const pending = create.isPending || update.isPending
  const { category } = target

  return (
    <Dialog open={open} onOpenChange={onOpenChange} dismissible={!pending}>
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>
          {category === null ? "Add category" : "Edit category"}
        </DialogTitle>
        <CategoryForm
          target={target}
          types={types}
          pending={pending}
          onSave={async (body) => {
            if (category === null) {
              await create.mutateAsync({ body })
              toast.add({ type: "success", title: `${body.category} added` })
            } else {
              await update.mutateAsync({ categoryId: category.id, body })
            }
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function CategoryTypeForm({
  type,
  pending,
  onSave,
}: {
  type: CategoryType | null
  pending: boolean
  onSave: (body: { name: string }) => Promise<unknown>
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [name, setName] = useState(type?.name ?? "")
  const [issues, setIssues] = useState<FieldIssues>({})

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const parsed = categoryTypeFormSchema.safeParse({ name })
    if (!parsed.success) {
      setIssues(zodIssues(parsed.error))
      focusFirstInvalid(formRef.current)
      return undefined
    }
    setIssues({})
    return onSave(parsed.data).catch((error: unknown) => {
      setIssues(serverIssues(error))
      focusFirstInvalid(formRef.current)
    })
  }

  return (
    <Stack
      render={
        <form
          ref={formRef}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
          }}
        />
      }
    >
      <Field invalid={issues.name !== undefined} disabled={pending}>
        <FieldLabel>Name</FieldLabel>
        <Input value={name} onValueChange={setName} />
        <IssueText message={issues.name} />
      </Field>
      <Row justify="end" wrap>
        <DialogClose disabled={pending}>Cancel</DialogClose>
        <Button type="submit" data-variant="solid" onClick={submit}>
          {type === null ? "Add type" : "Save changes"}
        </Button>
      </Row>
    </Stack>
  )
}

export function CategoryTypeDialog({
  open,
  onOpenChange,
  type,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: CategoryType | null
}) {
  const userId = useUserId()
  const create = useCreateCategoryType(userId)
  const update = useUpdateCategoryType(userId)
  const pending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange} dismissible={!pending}>
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>
          {type === null ? "Add type" : `Rename ${type.name}`}
        </DialogTitle>
        <CategoryTypeForm
          type={type}
          pending={pending}
          onSave={async (body) => {
            if (type === null) {
              await create.mutateAsync({ body })
              toast.add({ type: "success", title: `${body.name} added` })
            } else {
              await update.mutateAsync({ typeId: type.id, body })
            }
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
