import type { AssetRef } from "./refs"
import { assetLabel } from "./refs"

const POPULAR_CURRENCY_CODES = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "CNY",
  "INR",
  "CAD",
  "AUD",
  "CHF",
] as const

const SHARED_CURRENCY_REGIONS: Readonly<Record<string, string>> = {
  EUR: "AD AT AX BE BG BL CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM TF VA XK YT",
  USD: "US AS BQ EC FM GU IO MH MP PA PR PW SV TC TL UM VG VI",
  GBP: "GB GG IM JE GS",
  AUD: "AU CC CX HM KI NF NR TV",
  NZD: "NZ CK NU PN TK",
  CHF: "CH LI",
  DKK: "DK FO GL",
  NOK: "NO SJ BV",
  XOF: "BJ BF CI GW ML NE SN TG",
  XAF: "CM CF CG GA GQ TD",
  XCD: "AG AI DM GD KN LC MS VC",
  XPF: "NC PF WF",
  XCG: "CW SX",
  ILS: "IL PS",
  MAD: "MA EH",
}

const OWN_CURRENCY_REGIONS =
  "AE:AED AF:AFN AL:ALL AM:AMD AO:AOA AR:ARS AW:AWG AZ:AZN BA:BAM BB:BBD BD:BDT BH:BHD BI:BIF BM:BMD BN:BND BO:BOB BR:BRL BS:BSD BT:BTN BW:BWP BY:BYN BZ:BZD CA:CAD CD:CDF CL:CLP CN:CNY CO:COP CR:CRC CU:CUP CV:CVE CZ:CZK DJ:DJF DO:DOP DZ:DZD EG:EGP ER:ERN ET:ETB FJ:FJD FK:FKP GE:GEL GH:GHS GI:GIP GM:GMD GN:GNF GT:GTQ GY:GYD HK:HKD HN:HNL HT:HTG HU:HUF ID:IDR IN:INR IQ:IQD IR:IRR IS:ISK JM:JMD JO:JOD JP:JPY KE:KES KG:KGS KH:KHR KM:KMF KP:KPW KR:KRW KW:KWD KY:KYD KZ:KZT LA:LAK LB:LBP LK:LKR LR:LRD LS:LSL LY:LYD MD:MDL MG:MGA MK:MKD MM:MMK MN:MNT MO:MOP MR:MRU MU:MUR MV:MVR MW:MWK MX:MXN MY:MYR MZ:MZN NA:NAD NG:NGN NI:NIO NP:NPR OM:OMR PE:PEN PG:PGK PH:PHP PK:PKR PL:PLN PY:PYG QA:QAR RO:RON RS:RSD RU:RUB RW:RWF SA:SAR SB:SBD SC:SCR SD:SDG SE:SEK SG:SGD SH:SHP SL:SLE SO:SOS SR:SRD SS:SSP ST:STN SY:SYP SZ:SZL TH:THB TJ:TJS TM:TMT TN:TND TO:TOP TR:TRY TT:TTD TW:TWD TZ:TZS UA:UAH UG:UGX UY:UYU UZ:UZS VE:VES VN:VND VU:VUV WS:WST YE:YER ZA:ZAR ZM:ZMW ZW:ZWG"

const CURRENCY_BY_REGION: ReadonlyMap<string, string> = new Map([
  ...Object.entries(SHARED_CURRENCY_REGIONS).flatMap(([currency, regions]) =>
    regions.split(" ").map((region): [string, string] => [region, currency])
  ),
  ...OWN_CURRENCY_REGIONS.split(" ").map((pair): [string, string] => {
    const [region = "", currency = ""] = pair.split(":")
    return [region, currency]
  }),
])

function regionOf(tag: string, guess: boolean): string | undefined {
  try {
    const locale = new Intl.Locale(tag)
    return guess ? locale.maximize().region : locale.region
  } catch {
    return undefined
  }
}

// A tag that names its region ("en-GB") says where the reader is; a bare language ("en")
// only gets its most likely region when no tag does.
export function localeCurrencyCode(
  languages: readonly string[]
): string | null {
  const named = languages
    .map((tag) => regionOf(tag, false))
    .find((region) => region !== undefined)
  const region =
    named ??
    (languages[0] === undefined ? undefined : regionOf(languages[0], true))
  return region === undefined ? null : (CURRENCY_BY_REGION.get(region) ?? null)
}

export interface OrderedCurrencies {
  readonly suggested: readonly AssetRef[]
  readonly others: readonly AssetRef[]
}

export function orderCurrencies(
  currencies: readonly AssetRef[],
  localeCurrency: string | null
): OrderedCurrencies {
  const byTicker = new Map(
    currencies.map((currency) => [assetLabel(currency).toUpperCase(), currency])
  )
  const codes = new Set([
    ...(localeCurrency === null ? [] : [localeCurrency]),
    ...POPULAR_CURRENCY_CODES,
  ])
  const suggested = [...codes].flatMap((code) => {
    const currency = byTicker.get(code)
    return currency === undefined ? [] : [currency]
  })
  const suggestedIds = new Set(suggested.map((currency) => currency.assetId))
  return {
    suggested,
    others: currencies
      .filter((currency) => !suggestedIds.has(currency.assetId))
      .sort((a, b) => assetLabel(a).localeCompare(assetLabel(b))),
  }
}
