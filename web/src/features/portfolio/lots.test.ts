import { describe, expect, it } from "vitest"

import { assetOverviewFixture, VWRP } from "./fixtures"
import { buildLotRows } from "./lots"

const overview = assetOverviewFixture()
const holding = overview.assetsById[VWRP]

describe("buildLotRows", () => {
  it("orders every account's lots together by date, oldest first", () => {
    const rows = buildLotRows(holding!, overview)
    expect(rows.map((row) => row.accountLabel)).toEqual([
      "Trading 212 ISA",
      "Trading 212 ISA",
      "Interactive Brokers",
    ])
    const dates = rows.map((row) => row.lot.addedAt)
    expect([...dates].sort((a, b) => a - b)).toEqual(dates)
  })

  it("keeps a closed lot in the table", () => {
    const rows = buildLotRows(holding!, overview)
    expect(rows[0]?.lot.unitsRemaining).toBe(0)
  })

  it("keeps a closed lot's realised gain but has no percentage for it", () => {
    const closed = buildLotRows(holding!, overview)[0]?.lot
    expect(closed?.realisedGains).toBeCloseTo(64)
    expect(closed?.returnRatio).toBeNull()
  })

  it("states the account rather than inventing one when the lookup omits it", () => {
    const rows = buildLotRows(holding!, {
      ...overview,
      lookups: { assetsById: {}, accountsById: {} },
    })
    expect(rows[0]?.accountLabel).toBe("Unknown account")
  })
})
