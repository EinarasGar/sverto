import { SourceLink, StartFreeLink, StoreBadges } from "../cta"
import { BaseCurrencyControl, Statement } from "../statement"
import { Wrap } from "../ui"

export function HeroSection() {
  return (
    <section className="hero">
      <Wrap className="doc">
        <div className="hero__lead">
          <h1>One ledger for your groceries and your portfolio.</h1>
          <p className="hero__definition">
            <strong>
              Sverto is an open-source personal finance app and net worth
              tracker.
            </strong>{" "}
            It records your spending and your investments in one multi-currency
            ledger and works out your balances, gains and net worth from it.
          </p>
          <div className="actions">
            <div className="actions__main">
              <StartFreeLink />
              <SourceLink />
            </div>
            <StoreBadges />
          </div>
        </div>
        <BaseCurrencyControl />
        <Statement />
      </Wrap>
    </section>
  )
}
