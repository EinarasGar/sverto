import { describe, expect, it } from "vitest"

import { isCurrencyCode, normaliseCurrencyCode } from "./currency"

describe("isCurrencyCode", () => {
  it("accepts three-letter codes in any case", () => {
    expect(isCurrencyCode("GBP")).toBe(true)
    expect(isCurrencyCode("usd")).toBe(true)
    expect(isCurrencyCode(" EUR ")).toBe(true)
  })

  it("rejects tickers and non-strings", () => {
    expect(isCurrencyCode("AAPL")).toBe(false)
    expect(isCurrencyCode("")).toBe(false)
    expect(isCurrencyCode(null)).toBe(false)
    expect(isCurrencyCode(undefined)).toBe(false)
    expect(isCurrencyCode(840)).toBe(false)
  })
})

describe("normaliseCurrencyCode", () => {
  it("trims and upper-cases", () => {
    expect(normaliseCurrencyCode(" gbp ")).toBe("GBP")
  })
})
