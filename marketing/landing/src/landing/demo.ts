// The example month the page is illustrated with. None of it is a real account.
// Every figure printed anywhere on the page is computed here from the entries,
// rates and lots below, so two panels cannot disagree with each other.

import { addDays, daysBetween, formatDay } from "./day"
import {
  formatMoney,
  formatPercent,
  formatRate,
  money,
  REFERENCE_CURRENCIES,
  roundHalfAway,
  type Currency,
  type Money,
} from "./money"

type Day = "01" | "03" | "08" | "17" | "24" | "31"
type Pair = "EURGBP" | "EURUSD" | "GBPUSD"

/** Quote units per one base unit, times 10,000: EURGBP is pounds per euro. */
const RATES: Record<Day, Record<Pair, number>> = {
  "01": { EURGBP: 8613, EURUSD: 11413, GBPUSD: 13251 },
  "03": { EURGBP: 8561, EURUSD: 11423, GBPUSD: 13343 },
  "08": { EURGBP: 8542, EURUSD: 11404, GBPUSD: 13351 },
  "17": { EURGBP: 8492, EURUSD: 11445, GBPUSD: 13477 },
  "24": { EURGBP: 8546, EURUSD: 11377, GBPUSD: 13313 },
  "31": { EURGBP: 8560, EURUSD: 11524, GBPUSD: 13463 },
}

function pairOf(one: Currency, other: Currency) {
  const [base, quote] = [one, other].sort(
    (left, right) =>
      REFERENCE_CURRENCIES.indexOf(left) - REFERENCE_CURRENCIES.indexOf(right)
  ) as [Currency, Currency]
  return { base, quote, pair: `${base}${quote}` as Pair }
}

function convert(value: Money, to: Currency, day: Day): Money {
  if (value.currency === to) return value
  const { base, pair } = pairOf(value.currency, to)
  const perBase = RATES[day][pair]
  const exact =
    value.currency === base
      ? (value.minor * perBase) / 10_000
      : (value.minor * 10_000) / perBase
  return money(roundHalfAway(exact), to)
}

function rateOn(one: Currency, other: Currency, day: Day): string {
  const { base, quote, pair } = pairOf(one, other)
  return formatRate(base, quote, RATES[day][pair])
}

function inEveryReference<T>(build: (reference: Currency) => T) {
  return Object.fromEntries(
    REFERENCE_CURRENCIES.map((reference) => [reference, build(reference)])
  ) as Record<Currency, T>
}

const BROKER = "Trading 212"
const VWCE_BUY = { units: 12, price: 12490, fee: 100 }
const VWCE_PRICE_NOW = 12634

const SALARY = money(200_000, "GBP")
const RENT = money(-80_000)
const DIVIDEND = money(18_240, "USD")
const GROCERIES = money(-425)
const ALCOHOL = money(-910)
const RECEIPT = money(GROCERIES.minor + ALCOHOL.minor)
const TOLD = money(-3_000)
const TOLD_ACCOUNT = "N26"
const BUY_VALUE = money(VWCE_BUY.units * VWCE_BUY.price)
const BUY_PRICED = `${String(VWCE_BUY.units)} units at ${formatMoney(money(VWCE_BUY.price))}`

interface StatementLine {
  readonly day: Day
  readonly label: string
  readonly account: string
  readonly recorded: string
  readonly value: Money
  readonly anchor: string | null
  readonly trade?: boolean
}

const JULY: readonly StatementLine[] = [
  {
    day: "01",
    label: "Salary",
    account: "Revolut",
    recorded: formatMoney(SALARY, "always"),
    value: SALARY,
    anchor: "multi-currency",
  },
  {
    day: "03",
    label: "Rent",
    account: "N26",
    recorded: formatMoney(RENT),
    value: RENT,
    anchor: null,
  },
  {
    day: "08",
    label: "Buy 12 VWCE",
    account: BROKER,
    recorded: `+${String(VWCE_BUY.units)} VWCE`,
    value: BUY_VALUE,
    anchor: "how-it-works",
    trade: true,
  },
  {
    day: "17",
    label: "Dividend VUSA",
    account: BROKER,
    recorded: formatMoney(DIVIDEND, "always"),
    value: DIVIDEND,
    anchor: "investing",
  },
  {
    day: "24",
    label: "Lidl",
    account: "N26",
    recorded: formatMoney(RECEIPT),
    value: RECEIPT,
    anchor: "myra",
  },
]

/** How a line got from the currency it was recorded in to the base currency. */
function valuationNote(line: StatementLine, base: Currency): string | null {
  const converted = line.value.currency !== base
  const rate = `${rateOn(line.value.currency, base, line.day)}, the rate on ${line.day} Jul`
  if (!line.trade) return converted ? rate : null
  return converted
    ? `${BUY_PRICED}; ${rate}`
    : `${BUY_PRICED} each, paid from cash`
}

const INVESTMENTS = money(9_631_872)
const INVESTMENTS_PAID = 8_144_632
const BEST_HOLDING = { ticker: "VUSA", value: 6_035_618, paid: 4_910_990 }

const NET_WORTH_PARTS = [
  { label: "Cash", value: money(1_890_411) },
  { label: "Investments", value: INVESTMENTS },
  { label: "Property", value: money(31_000_000) },
  { label: "Mortgage", value: money(-20_373_977) },
] as const

export const DEMO_STATEMENT = {
  period: "1 to 31 July 2026",
  closes: "31 July",
  rows: JULY.map((line) => ({
    date: `${line.day} Jul`,
    label: line.label,
    account: line.account,
    recorded: line.recorded,
    anchor: line.anchor,
    value: inEveryReference((base) =>
      formatMoney(
        convert(line.value, base, line.day),
        line.trade ? "auto" : "always"
      )
    ),
    note: inEveryReference((base) => valuationNote(line, base)),
  })),
  netWorth: inEveryReference((base) => {
    const parts = NET_WORTH_PARTS.map((part) => ({
      label: part.label,
      value: convert(part.value, base, "31"),
    }))
    const total = parts.reduce((sum, part) => sum + part.value.minor, 0)
    return {
      total: formatMoney(money(total, base)),
      parts: parts.map((part) => ({
        label: part.label,
        negative: part.value.minor < 0,
        amount: formatMoney(money(Math.abs(part.value.minor), base)),
      })),
    }
  }),
} as const

export const DEMO_SALARY = {
  amount: formatMoney(SALARY),
  daysInMonth: 31,
  through: inEveryReference((base) =>
    (Object.keys(RATES) as Day[]).sort().map((day) => {
      const value = convert(SALARY, base, day)
      return {
        day: Number(day),
        minor: value.minor,
        value: formatMoney(value),
      }
    })
  ),
} as const

// A second, smaller example for the net worth chart: an empty ledger and its first two months,
// in one currency, so that every move of the line has a single cause.

const FUND = { ticker: "IWDA", units: 80, price: 10_840, fee: 100 }
const FUND_COST = FUND.units * FUND.price + FUND.fee

/** The fund's closing price on each day from the purchase to the end of April. */
const FUND_CLOSES = [
  10840, 10877, 10916, 10916, 10916, 11009, 10994, 11035, 11061, 11089, 11089,
  11089, 11122, 11122, 11170, 11191, 11230, 11230, 11230, 11122, 11078, 11078,
  11013, 11013, 11013, 11013, 11013, 10873, 10832, 10759, 10710, 10710, 10710,
  10797, 10827, 10912, 10948, 10948, 10948, 10948, 11013, 10971, 10970, 11028,
  11100, 11100, 11100, 11154, 11152, 11206, 11209,
]

interface LedgerEntry {
  readonly day: string
  readonly label: string
  /** What the entry did to all cash taken together. */
  readonly cash: number
  readonly units?: number
  readonly moved?: Money
  readonly note?: string
}

const NEW_LEDGER: readonly LedgerEntry[] = [
  { day: "2026-03-02", label: "Savings paid in", cash: 1_200_000 },
  {
    day: "2026-03-09",
    label: `Transfer to ${BROKER}`,
    cash: 0,
    moved: money(900_000),
    note: "Net worth unchanged",
  },
  {
    day: "2026-03-11",
    label: `Buy ${String(FUND.units)} ${FUND.ticker}`,
    cash: -FUND_COST,
    units: FUND.units,
    note: `Net worth ${formatMoney(money(-FUND.fee))}, the fee`,
  },
  { day: "2026-03-24", label: "Car repair", cash: -42_000 },
  { day: "2026-04-01", label: "Rent", cash: -95_000 },
  { day: "2026-04-17", label: "Flights", cash: -36_420 },
]

const LEDGER_OPENED = NEW_LEDGER[0]?.day ?? ""

function daysIn(day: string): number {
  return daysBetween(LEDGER_OPENED, day)
}

function netWorthByDay(): number[] {
  const bought = daysIn(NEW_LEDGER.find((entry) => entry.units)?.day ?? "")
  let cash = 0
  let units = 0
  return Array.from({ length: bought + FUND_CLOSES.length }, (_, day) => {
    for (const entry of NEW_LEDGER) {
      if (daysIn(entry.day) !== day) continue
      cash += entry.cash
      units += entry.units ?? 0
    }
    return cash + units * (FUND_CLOSES[day - bought] ?? 0)
  })
}

const NET_WORTH = netWorthByDay()

export const DEMO_WORTH = {
  opened: LEDGER_OPENED,
  closes: formatDay(addDays(LEDGER_OPENED, NET_WORTH.length - 1)),
  /** Net worth at the end of each day, in minor units, from the day the ledger was opened. */
  series: NET_WORTH,
  entries: NEW_LEDGER.map((entry) => ({
    at: daysIn(entry.day),
    date: formatDay(entry.day).slice(0, 6),
    label: entry.label,
    note: entry.note ?? null,
    amount: entry.moved
      ? formatMoney(entry.moved)
      : formatMoney(money(entry.cash), "always"),
  })),
} as const

interface Lot {
  readonly name: string
  readonly opened: string
  readonly units: number
  readonly price: number
  readonly fee: number
  readonly sold?: { on: string; price: number; fee: number }
}

const LOTS: readonly Lot[] = [
  {
    name: "Lot 1",
    opened: "2023-11-14",
    units: 10,
    price: 9840,
    fee: 100,
    sold: { on: "2026-01-16", price: 11960, fee: 100 },
  },
  { name: "Lot 2", opened: "2024-03-11", units: 14, price: 10482, fee: 100 },
  {
    name: "Lot 3",
    opened: "2026-07-08",
    units: VWCE_BUY.units,
    price: VWCE_BUY.price,
    fee: VWCE_BUY.fee,
  },
]

/** The days the position is shown on. Days are ISO strings, so they sort as text. */
const POSITION_DAYS = ["2024-03-11", "2026-01-16", "2026-07-08", "2026-07-31"]

function basisOf(lot: Lot): number {
  return lot.units * lot.price + lot.fee
}

function unitPriceOn(day: string): number {
  const bought = LOTS.find((lot) => lot.opened === day)
  const sold = LOTS.find((lot) => lot.sold?.on === day)
  return bought?.price ?? sold?.sold?.price ?? VWCE_PRICE_NOW
}

function isClosed(lot: Lot, day: string): boolean {
  return lot.sold !== undefined && lot.sold.on <= day
}

/** What an open lot is worth on a day. Before it is bought and after it is sold, the figure stays where it was. */
function valueOn(lot: Lot, day: string): number {
  const from = day < lot.opened ? lot.opened : day
  const held = lot.sold && lot.sold.on < from ? lot.sold.on : from
  return lot.units * unitPriceOn(held)
}

/**
 * A figure along the timeline. `from` is its value on each day, after that day's trade.
 * `toward` is the value it has reached just before the next day's trade, so a figure that
 * a trade changes outright (the total, when a lot is sold) has a gap between the two.
 */
function track(valueAt: (state: string, priced: string) => number) {
  return {
    from: POSITION_DAYS.map((day) => valueAt(day, day)),
    toward: POSITION_DAYS.slice(1).map((next, index) =>
      valueAt(POSITION_DAYS[index] ?? next, next)
    ),
  }
}

function openOn(day: string): readonly Lot[] {
  return LOTS.filter((lot) => lot.opened <= day && !isClosed(lot, day))
}

function sumOf(lots: readonly Lot[], amount: (lot: Lot) => number): number {
  return lots.reduce((sum, lot) => sum + amount(lot), 0)
}

function totalValue(state: string, priced: string): number {
  return sumOf(openOn(state), (lot) => lot.units * unitPriceOn(priced))
}

function totalBasis(day: string): number {
  return sumOf(openOn(day), basisOf)
}

export const DEMO_POSITION = {
  ticker: "VWCE",
  name: "Vanguard FTSE All-World UCITS ETF, accumulating",
  account: BROKER,
  days: POSITION_DAYS,
  steps: POSITION_DAYS.map((day) => {
    const bought = LOTS.find((lot) => lot.opened === day)
    const sold = LOTS.find((lot) => lot.sold?.on === day)
    return {
      date: formatDay(day),
      event: bought
        ? `Buy ${String(bought.units)}`
        : sold
          ? `Sell ${String(sold.units)}`
          : "Month end",
    }
  }),
  unitPrice: track((_, priced) => unitPriceOn(priced)),
  lots: LOTS.map((lot) => {
    const basis = basisOf(lot)
    return {
      name: lot.name,
      opened: formatDay(lot.opened),
      units: String(lot.units),
      pricePaid: formatMoney(money(lot.price)),
      basis: formatMoney(money(basis)),
      held: POSITION_DAYS.map((day) => lot.opened <= day),
      isNew: POSITION_DAYS.map((day) => lot.opened === day),
      closed: POSITION_DAYS.map((day) => isClosed(lot, day)),
      sale: lot.sold
        ? {
            price: formatMoney(money(lot.sold.price)),
            date: formatDay(lot.sold.on),
            realised: formatMoney(
              money(
                (lot.sold.price - lot.price) * lot.units -
                  lot.fee -
                  lot.sold.fee
              ),
              "always"
            ),
          }
        : null,
      value: track((_, priced) => valueOn(lot, priced)),
      gain: track((_, priced) => valueOn(lot, priced) - basis),
      gainRatio: track((_, priced) => (valueOn(lot, priced) - basis) / basis),
    }
  }),
  total: {
    units: POSITION_DAYS.map((day) =>
      String(sumOf(openOn(day), (lot) => lot.units))
    ),
    basis: POSITION_DAYS.map((day) => formatMoney(money(totalBasis(day)))),
    openLots: POSITION_DAYS.map((day) => {
      const count = openOn(day).length
      return `${String(count)} open ${count === 1 ? "lot" : "lots"}`
    }),
    value: track(totalValue),
    gain: track(
      (state, priced) => totalValue(state, priced) - totalBasis(state)
    ),
    gainRatio: track(
      (state, priced) =>
        (totalValue(state, priced) - totalBasis(state)) / totalBasis(state)
    ),
  },
} as const

export const DEMO_PORTFOLIO = {
  value: formatMoney(INVESTMENTS),
  gain: formatMoney(money(INVESTMENTS.minor - INVESTMENTS_PAID)),
  gainRatio: formatPercent(
    (INVESTMENTS.minor - INVESTMENTS_PAID) / INVESTMENTS_PAID
  ),
  best: {
    ticker: BEST_HOLDING.ticker,
    gain: formatMoney(money(BEST_HOLDING.value - BEST_HOLDING.paid), "always"),
    gainRatio: formatPercent(
      (BEST_HOLDING.value - BEST_HOLDING.paid) / BEST_HOLDING.paid
    ),
  },
} as const

export const DEMO_RECEIPT = {
  lines: [
    { item: "Milk 1L", price: "1.35" },
    { item: "Sourdough", price: "2.90" },
    { item: "Švyturys Ekstra 4pk", price: "9.10" },
  ],
  total: (Math.abs(RECEIPT.minor) / 100).toFixed(2),
  currency: RECEIPT.currency,
  stamp: "24/07/2026 18:42",
} as const

export const DEMO_PROPOSAL = {
  merchant: "Lidl, Vilnius",
  meta: "24 Jul 2026 · N26",
  amount: formatMoney(RECEIPT),
  entries: [
    { label: "Groceries", amount: formatMoney(GROCERIES) },
    { label: "Alcohol & Bars", amount: formatMoney(ALCOHOL) },
  ],
} as const

/** A purchase the visitor describes to Myra in a sentence, and the draft that comes back. */
export const DEMO_TOLD = {
  said: `I bought groceries at Maxima for ${String(Math.abs(TOLD.minor) / 100)} euros today, from my ${TOLD_ACCOUNT}. Add it.`,
  merchant: "Maxima",
  meta: `${formatDay("2026-07-31")} · ${TOLD_ACCOUNT}`,
  amount: formatMoney(TOLD),
  entries: [{ label: "Groceries", amount: formatMoney(TOLD) }],
} as const
