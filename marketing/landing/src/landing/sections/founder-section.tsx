import { Wrap } from "../ui"

export function FounderSection() {
  return (
    <section id="founder" className="sheet">
      <Wrap className="doc">
        <div className="founder__letter">
          <h2>It started with a coin collection.</h2>
          <div className="prose">
            <p>
              I was fourteen and had just learned HTML, so I built a page to
              track my euro coins: which country each one came from, which ones
              were still missing. It was the first thing I built to keep track
              of money.
            </p>
            <p>
              Since then I’ve lived in a few countries and been paid in a few
              currencies, running the same patched-together setup as everyone
              else. In 2023 I stopped waiting for someone to build the obvious
              thing and started building Sverto.
            </p>
            <p>
              You should know what you’re signing up with: Sverto is one person.
              That’s a fair thing to hesitate over. Finance apps do shut down,
              and they usually take the data with them. So it is built so that
              you are not betting on me. The application is open source in full,
              the same one running here, and you can export everything whenever
              you want. If I stop, your ledger doesn’t.
            </p>
            <p>
              I run my own finances on Sverto, so I’m building it to last. The
              subscription, when it arrives, will pay for what that takes: the
              market data, the integrations, the servers and my time.
            </p>
          </div>
          <p className="founder__name">
            Einaras Garbašauskas
            <span>Founder, MB Sverto, Vilnius</span>
          </p>
        </div>
      </Wrap>
    </section>
  )
}
