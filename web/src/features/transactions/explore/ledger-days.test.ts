import { describe, expect, it } from "vitest"

import type { LedgerRow, NativeAmount } from "../api"
import {
  assetUnitsOf,
  groupRowsByDay,
  ledgerCurrencyAmounts,
  toLedgerRows,
  toLookupIndex,
} from "../api"
import {
  accountFees,
  ACCOUNT_CURRENT,
  ASSET_GBP,
  cashDividend,
  entry,
  ghostTransfer,
  groupItem,
  individualItem,
  lookupTables,
  regular,
} from "../api/fixtures"

import { transactionRowIndex, visibleTransactionIds } from "./ledger-days"

const lookup = toLookupIndex(lookupTables)

function rows(): LedgerRow[] {
  return toLedgerRows(
    [
      individualItem(
        regular({
          fees: [
            {
              account_id: ACCOUNT_CURRENT,
              asset_id: ASSET_GBP,
              amount: -1.5,
              entry_id: 900,
              fee_type: "transaction",
            },
          ],
        })
      ),
      individualItem(cashDividend()),
      individualItem(accountFees()),
      individualItem(ghostTransfer()),
      groupItem([regular({ transaction_id: "tx-a" }), accountFees()]),
    ],
    lookup
  )
}

function days() {
  return groupRowsByDay(rows())
}

function amountsOf(totals: readonly NativeAmount[]) {
  return totals.map((total) => [
    total.asset.ticker,
    Math.round(assetUnitsOf(total) * 100) / 100,
  ])
}

describe("what the drawer can step through", () => {
  it("walks the transactions in the order they are painted", () => {
    expect(visibleTransactionIds(days(), new Set())).toEqual([
      "tx-regular",
      "tx-dividend",
      "tx-fee",
      "tx-ghost",
    ])
  })

  it("adds a group's children only once the group is open", () => {
    expect(visibleTransactionIds(days(), new Set(["group-1"]))).toEqual([
      "tx-regular",
      "tx-dividend",
      "tx-fee",
      "tx-ghost",
      "tx-a",
      "tx-fee",
    ])
  })

  it("indexes every loaded transaction, open group or not", () => {
    const index = transactionRowIndex(days())
    expect(Object.keys(index).sort()).toEqual(
      ["tx-a", "tx-dividend", "tx-fee", "tx-ghost", "tx-regular"].sort()
    )
    expect(index["tx-regular"]?.description.primary).toBe("Tesco")
  })
})

describe("what a row contributes to a subtotal", () => {
  it("counts currency entries and fees, and never a non-currency holding", () => {
    const [purchase] = toLedgerRows(
      [
        individualItem({
          type: "asset_purchase",
          transaction_id: "tx-buy",
          date: 1_753_920_000,
          purchase_change: entry(ACCOUNT_CURRENT, 40, 8),
          cash_outgoings_change: entry(ACCOUNT_CURRENT, 1, -672.8),
        }),
      ],
      lookup
    )
    expect(purchase).toBeDefined()
    expect(amountsOf(ledgerCurrencyAmounts(purchase!))).toEqual([
      ["GBP", -672.8],
    ])
  })
})
