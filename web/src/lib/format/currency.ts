export type CurrencyDisplay = "narrowSymbol" | "symbol" | "code" | "name"

const CURRENCY_CODE = /^[A-Za-z]{3}$/

export function isCurrencyCode(code: unknown): code is string {
  return typeof code === "string" && CURRENCY_CODE.test(code.trim())
}

export function normaliseCurrencyCode(code: string): string {
  return code.trim().toUpperCase()
}
