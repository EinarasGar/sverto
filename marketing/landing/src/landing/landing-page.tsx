import type { Commit } from "./commits"
import { LandingFooter } from "./landing-footer"
import { LandingHeader } from "./landing-header"
import { ClientsSection } from "./sections/clients-section"
import { CloseSection } from "./sections/close-section"
import { CurrencySection } from "./sections/currency-section"
import { DerivationSection } from "./sections/derivation-section"
import { FaqSection } from "./sections/faq-section"
import { FounderSection } from "./sections/founder-section"
import { HeroSection } from "./sections/hero-section"
import { InvestingSection } from "./sections/investing-section"
import { MyraSection } from "./sections/myra-section"
import { PricingSection } from "./sections/pricing-section"
import { ProblemSection } from "./sections/problem-section"
import { TrustSection } from "./sections/trust-section"

const DAY_MONTH_YEAR = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

export function LandingPage({
  commits,
  builtAt,
}: {
  commits: readonly Commit[]
  builtAt: Date
}) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to the content
      </a>
      <LandingHeader />
      <main id="content">
        <HeroSection />
        <ProblemSection />
        <DerivationSection />
        <InvestingSection />
        <CurrencySection />
        <MyraSection />
        <ClientsSection />
        <TrustSection commits={commits} />
        <PricingSection />
        <FounderSection />
        <FaqSection />
        <CloseSection />
      </main>
      <LandingFooter updated={DAY_MONTH_YEAR.format(builtAt)} />
    </>
  )
}
