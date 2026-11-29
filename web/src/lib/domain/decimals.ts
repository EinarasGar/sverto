// The server sends every decimal as a JSON string while the generated client types it
// `number`: `a + b` concatenates. Every wire decimal goes through here before arithmetic.
export function decimal(value: number | string | null | undefined): number {
  return decimalOrNull(value) ?? 0
}

export function decimalOrNull(
  value: number | string | null | undefined
): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === "number") return Number.isFinite(value) ? value : null
  const parsed = Number(value.trim())
  return Number.isFinite(parsed) ? parsed : null
}
