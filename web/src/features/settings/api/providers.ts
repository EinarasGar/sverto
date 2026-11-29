export const PROVIDER_KINDS = [
  "truelayer",
  "trading212",
  "enablebanking",
] as const

export type ProviderKind = (typeof PROVIDER_KINDS)[number]

export type ProviderCredential = "oauth" | "apiKey"

export interface ProviderCatalogueEntry {
  readonly kind: ProviderKind
  readonly name: string
  readonly tagline: string
  readonly credential: ProviderCredential
}

// No endpoint lists the available providers with display names: the kinds are seeded
// strings on the server, so the catalogue is owned here.
export const PROVIDER_CATALOGUE: readonly ProviderCatalogueEntry[] = [
  {
    kind: "truelayer",
    name: "TrueLayer",
    tagline: "Bank accounts via Open Banking",
    credential: "oauth",
  },
  {
    kind: "enablebanking",
    name: "Enable Banking",
    tagline: "European banks via Open Banking",
    credential: "oauth",
  },
  {
    kind: "trading212",
    name: "Trading 212",
    tagline: "Investment account history",
    credential: "apiKey",
  },
]

export function providerName(kind: string): string {
  return PROVIDER_CATALOGUE.find((entry) => entry.kind === kind)?.name ?? kind
}
