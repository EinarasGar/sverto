import { COMPANY } from "./company"

export const LANDING_SOURCE_URL = "https://github.com/EinarasGar/sverto"
export const LANDING_ISSUES_URL = `${LANDING_SOURCE_URL}/issues`
export const LANDING_COMMITS_URL = `${LANDING_SOURCE_URL}/commits/main`
export const LANDING_LICENCE_URL = `${LANDING_SOURCE_URL}/blob/main/LICENSE`
export const LANDING_ANALYTICS_URL = "https://plausible.io/sverto.com"
export const LANDING_APP_STORE_URL =
  "https://apps.apple.com/app/sverto/id6819424663"
export const LANDING_GOOGLE_PLAY_URL =
  "https://play.google.com/store/apps/details?id=com.sverto.app"

export interface LandingLink {
  readonly label: string
  readonly target: string
}

export const LANDING_NAV: readonly LandingLink[] = [
  { label: "How it works", target: "/#how-it-works" },
  { label: "Investing", target: "/#investing" },
  { label: "Multi-currency", target: "/#multi-currency" },
  { label: "Myra", target: "/#myra" },
  { label: "Self-hosting", target: "/#self-hosting" },
  { label: "Pricing", target: "/#pricing" },
]

export interface LandingFooterGroup {
  readonly title: string
  readonly links: readonly LandingLink[]
}

export const LANDING_FOOTER_GROUPS: readonly LandingFooterGroup[] = [
  {
    title: "Product",
    links: [
      ...LANDING_NAV,
      { label: "Apps", target: "/#apps" },
      { label: "Questions", target: "/#faq" },
    ],
  },
  {
    title: "Open source",
    links: [
      { label: "Source on GitHub", target: LANDING_SOURCE_URL },
      { label: "Commit history", target: LANDING_COMMITS_URL },
      { label: "AGPL-3.0 licence", target: LANDING_LICENCE_URL },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact", target: `mailto:${COMPANY.contactEmail}` },
      { label: "Privacy", target: "/privacy/" },
      { label: "Terms", target: "/terms/" },
      { label: "Public analytics", target: LANDING_ANALYTICS_URL },
    ],
  },
]

export function isExternalTarget(target: string): boolean {
  return target.startsWith("http")
}
