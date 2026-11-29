import type { UserId } from "@/lib/query"

import { SelectField } from "./fields"
import { CATEGORY_LABEL } from "./group-copy"
import { CATEGORY_PLACEHOLDER } from "./copy"
import { useEditorReferences } from "./references"

export function GroupCategoryField({
  userId,
  value,
  onChange,
  errors,
}: {
  userId: UserId
  value: number | null
  onChange: (categoryId: number | null) => void
  errors: readonly string[]
}) {
  const references = useEditorReferences(userId)

  return (
    <SelectField
      label={CATEGORY_LABEL}
      placeholder={CATEGORY_PLACEHOLDER}
      value={value === null ? "" : String(value)}
      options={references.categoryOptions}
      errors={errors}
      onChange={(next) => {
        onChange(next === "" ? null : Number(next))
      }}
    />
  )
}
