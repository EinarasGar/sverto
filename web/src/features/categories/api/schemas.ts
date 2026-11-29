import { z } from "zod"

import type { CreateCategoryRequest, CreateCategoryTypeRequest } from "@/api"

const CATEGORY_NAME_MAX_LENGTH = 100
const CATEGORY_ICON_MAX_LENGTH = 50
const CATEGORY_TYPE_NAME_MAX_LENGTH = 50

function requiredText(max: number, missing: string) {
  return z
    .string()
    .trim()
    .min(1, missing)
    .max(max, `Use at most ${max} characters.`)
}

export const categoryFormSchema = z.object({
  category: requiredText(CATEGORY_NAME_MAX_LENGTH, "Enter a name."),
  icon: requiredText(CATEGORY_ICON_MAX_LENGTH, "Choose an icon."),
  category_type_id: z.int().positive("Choose a type."),
}) satisfies z.ZodType<CreateCategoryRequest>

export const categoryTypeFormSchema = z.object({
  name: requiredText(CATEGORY_TYPE_NAME_MAX_LENGTH, "Enter a name."),
}) satisfies z.ZodType<CreateCategoryTypeRequest>
