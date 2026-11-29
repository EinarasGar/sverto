import { describe, expect, it } from "vitest"

import { lastPointBy, suggestedAmount } from "./amount-suggestion"

describe("suggestedAmount", () => {
  it("works out the side left empty, cash to pence and units to six places", () => {
    expect(suggestedAmount({ units: 3, cash: null, price: 132.456 })).toEqual({
      side: "cash",
      value: 397.37,
    })
    expect(suggestedAmount({ units: null, cash: 500, price: 132 })).toEqual({
      side: "units",
      value: 3.787879,
    })
  })

  it("suggests nothing once both amounts are typed, or without a price", () => {
    expect(suggestedAmount({ units: 3, cash: 400, price: 132 })).toBeNull()
    expect(suggestedAmount({ units: 3, cash: null, price: 0 })).toBeNull()
  })
})

describe("lastPointBy", () => {
  it("takes the last price on or before the day, never a later one", () => {
    const point = (day: number, rate: number) => ({
      date: new Date(Date.UTC(2026, 2, day, 12)),
      rate,
    })
    const points = [point(10, 100), point(12, 120), point(14, 140)]
    const endOf13th = new Date(Date.UTC(2026, 2, 13, 23, 59, 59))

    expect(lastPointBy(points, endOf13th)?.rate).toBe(120)
    expect(lastPointBy(points, new Date(Date.UTC(2026, 2, 9)))).toBeNull()
  })
})
