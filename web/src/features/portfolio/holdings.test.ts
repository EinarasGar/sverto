import { describe, expect, it } from "vitest"

import { buildAccountsView } from "@/features/accounts/api"
import { buildHoldingsView, foldHoldings } from "@/features/portfolio/api"

import {
  BTC,
  CREDIT_CARD,
  CURRENT,
  foldableHoldingsFixture,
  GBP,
  holdingsFixture,
  holdingsResponse,
  HOUSE,
  HOUSE_ACCOUNT,
  HOUSE_PROPERTY,
  IBKR,
  ISA,
  LINKED_MORTGAGE,
  overviewFixture,
  propertiesFixture,
  UNPRICED,
  VWRP,
} from "./fixtures"
import { buildHoldingRows, summariseHoldings } from "./holdings"
import { buildFilterGroups, excludedAccountIds } from "./portfolio-filter"

const EMPTIED = "abababab-0000-0000-0000-000000000000"
const holdings = holdingsFixture()
const overview = overviewFixture()
const rows = buildHoldingRows(foldHoldings(holdings), overview, new Set())
const byKey = new Map(rows.map((row) => [row.assetId, row]))

describe("buildHoldingRows", () => {
  it("keeps every asset the user holds, including the ones the overview drops", () => {
    expect(rows.map((row) => row.assetId)).toEqual([BTC, GBP, VWRP, UNPRICED])
    expect(overview.assets.map((asset) => asset.assetId)).not.toContain(GBP)
  })

  it("attaches lifetime figures only where the overview has a position", () => {
    expect(byKey.get(VWRP)?.lifetime?.totalGains).toBeCloseTo(311.4)
    expect(byKey.get(GBP)?.lifetime).toBeNull()
    expect(byKey.get(UNPRICED)?.lifetime).toBeNull()
  })

  it("marks a currency asset as cash from its asset type, not its name", () => {
    expect(byKey.get(GBP)?.isCash).toBe(true)
    expect(byKey.get(BTC)?.isCash).toBe(false)
  })

  it("lists each account holding the asset, richest first", () => {
    expect(
      byKey.get(VWRP)?.accounts.map((account) => account.accountId)
    ).toEqual([IBKR, ISA])
    expect(byKey.get(VWRP)?.accounts[0]?.position?.totalGains).toBeCloseTo(
      103.2
    )
  })

  it("carries a rateless holding with a null value rather than a zero", () => {
    const unpriced = byKey.get(UNPRICED)
    expect(unpriced?.ratelessCount).toBe(1)
    expect(unpriced?.value).toBeNull()
    expect(unpriced?.accounts[0]?.value).toBeNull()
    expect(unpriced?.accounts[0]?.accountId).toBe(CURRENT)
  })

  it("falls back to a stated placeholder when the lookup table omitted the asset", () => {
    expect(byKey.get(UNPRICED)?.label).toBe(`Asset ${String(UNPRICED)}`)
  })

  it("names a house without units, while other assets keep theirs", () => {
    const HOUSE = 11
    const withHouse = buildHoldingsView({
      holdings: [
        ...holdingsResponse.holdings,
        { account_id: CURRENT, asset_id: HOUSE, units: 1, value: 328000 },
      ],
      lookup_tables: {
        ...holdingsResponse.lookup_tables,
        assets: [
          ...holdingsResponse.lookup_tables.assets,
          {
            asset_id: HOUSE,
            asset_type: 8,
            name: "Flat 12",
            ticker: "HOME-30D7F2E7",
          },
        ],
      },
    })
    const house = buildHoldingRows(
      foldHoldings(withHouse),
      overview,
      new Set()
    ).find((row) => row.assetId === HOUSE)
    expect(house?.label).toBe("Flat 12")
    expect(house?.subLabel).toBeNull()
    expect(byKey.get(VWRP)?.subLabel).toBe("Vanguard FTSE All-World")
    expect(house?.units).toBeNull()
    expect(house?.accounts[0]?.units).toBeNull()
    expect(byKey.get(VWRP)?.units).toBe(38)
  })
})

describe("summariseHoldings", () => {
  const summary = summariseHoldings(foldHoldings(holdings), overview, new Set())

  it("totals exactly the values and gains the table prints", () => {
    expect(summary.holdingsTotal).toBeCloseTo(holdings.totalValue)
    expect(summary.totalGains).toBeCloseTo(overview.totals.totalGains)
  })

  it("foots to the pence printed in each row, not to the unrounded sum", () => {
    const view = buildHoldingsView({
      holdings: [
        { account_id: ISA, asset_id: VWRP, units: 1, value: 1678.194 },
        { account_id: IBKR, asset_id: BTC, units: 1, value: 166405.82 },
      ],
      lookup_tables: holdingsResponse.lookup_tables,
    })
    const footed = summariseHoldings(foldHoldings(view), overview, new Set())
    expect(footed.holdingsTotal).toBeCloseTo(1678.19 + 166405.82, 6)
  })
})

describe("folding properties and liabilities", () => {
  const view = foldableHoldingsFixture()

  it("keeps debt out of the currency row and folds linked loans into the property", () => {
    const summary = summariseHoldings(
      foldHoldings(view, propertiesFixture()),
      overview,
      new Set()
    )
    const house = summary.rows.find((row) => row.property !== null)

    expect(summary.rows.find((row) => row.assetId === GBP)?.value).toBe(4200)
    expect(house?.key).toBe(`property:${HOUSE_PROPERTY}`)
    expect(house?.value).toBe(164000 - 80153)
    expect(house?.property).toMatchObject({
      assetValue: 164000,
      loanBalance: -80153,
    })
    expect(summary.liabilities.map((row) => row.accountId)).toEqual([
      CREDIT_CARD,
    ])
    expect(summary.holdingsTotal + summary.liabilitiesTotal).toBeCloseTo(
      view.totalValue
    )
  })

  it("lists an unlinked mortgage as a liability and the house as a plain asset", () => {
    const folded = foldHoldings(view)

    expect(folded.liabilities.map((entry) => entry.accountId)).toEqual([
      LINKED_MORTGAGE,
      CREDIT_CARD,
    ])
    expect(folded.assetsById[HOUSE]?.value).toBe(164000)
    expect(folded.assetsById[GBP]?.value).toBe(4200)
  })
})

describe("hiding accounts", () => {
  it("splits a row across shown and hidden accounts and totals only what is shown", () => {
    const summary = summariseHoldings(
      foldHoldings(foldableHoldingsFixture(), propertiesFixture()),
      overview,
      new Set([ISA, HOUSE_ACCOUNT, LINKED_MORTGAGE, CREDIT_CARD])
    )
    const vwrp = summary.rows.find((row) => row.assetId === VWRP)

    expect(vwrp).toMatchObject({ value: 2457.6, hidden: false })
    expect(vwrp?.hiddenValue).toBeCloseTo(1433.6)
    expect(vwrp?.lifetime?.totalGains).toBeCloseTo(103.2)
    expect(summary.rows.at(-1)).toMatchObject({
      key: `property:${HOUSE_PROPERTY}`,
      hidden: true,
      value: 164000 - 80153,
    })
    expect(summary.holdingsTotal).toBeCloseTo(2457.6 + 28098 + 4200)
    expect(summary.liabilities.map((row) => row.hidden)).toEqual([true])
    expect(summary.liabilitiesTotal).toBe(0)
  })

  it("leaves a hidden account's sold-out positions out of a shown row's lifetime gains", () => {
    const soldOutOfIsa = buildHoldingsView({
      holdings: holdingsResponse.holdings.filter(
        (holding) => holding.account_id !== ISA
      ),
      lookup_tables: holdingsResponse.lookup_tables,
    })
    const vwrp = buildHoldingRows(
      foldHoldings(soldOutOfIsa),
      overview,
      new Set([ISA])
    ).find((row) => row.assetId === VWRP)

    expect(vwrp).toMatchObject({ hidden: false, hiddenValue: 0 })
    expect(vwrp?.lifetime?.totalGains).toBeCloseTo(103.2)
  })
})

describe("filter exclusions", () => {
  it("excludes only what the rows on screen hide, a property with its loans", () => {
    const view = foldableHoldingsFixture()
    const folded = foldHoldings(view, propertiesFixture())
    const excluded = (saved: string[]) =>
      excludedAccountIds(
        buildFilterGroups(view, folded, new Set(saved), undefined, undefined)
      )

    expect(excluded([HOUSE_ACCOUNT])).toEqual(
      [HOUSE_ACCOUNT, LINKED_MORTGAGE].sort()
    )
    // A loan hidden as a liability, since linked to a shown property; an emptied account.
    expect(
      excluded([LINKED_MORTGAGE, "dddddddd-0000-0000-0000-000000000000"])
    ).toEqual([])
  })

  it("excludes an unticked account that holds nothing today, so its past leaves the chart", () => {
    const view = foldableHoldingsFixture()
    const properties = propertiesFixture()
    const accounts = buildAccountsView({
      accounts: [
        {
          account_id: EMPTIED,
          account_type: 5,
          liquidity_type: 1,
          name: "Old pension",
          ownership_share: 1,
          suggested_currency: null,
          hidden: true,
        },
      ],
      lookup_tables: {
        account_types: [{ id: 5, name: "Personal Pension" }],
        account_liquidity_types: [],
        assets: [],
      },
    })
    const groups = buildFilterGroups(
      view,
      foldHoldings(view, properties),
      new Set([EMPTIED]),
      accounts,
      properties
    )
    expect(excludedAccountIds(groups)).toEqual([EMPTIED])
  })
})
