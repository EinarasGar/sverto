import { z } from "zod"

// Search params get hand-edited, so a bad one falls back to "not set" instead of
// failing the route.
export const optionalText = z.string().optional().catch(undefined)

export function optionalEnum<const T extends readonly [string, ...string[]]>(
  values: T
) {
  return z.enum(values).optional().catch(undefined)
}
