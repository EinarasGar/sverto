import { appUrl } from "../app-url"
import { LANDING_SOURCE_URL } from "../links"
import { ButtonLink, Wrap } from "../ui"

const FARES = [
  {
    row: "Price",
    hosted: "€0 during launch",
    own: "€0",
    strong: true,
  },
  {
    row: "Where it runs",
    hosted: "Europe, run for you",
    own: "Your own server, Postgres, file storage and backups",
  },
  {
    row: "Market data and Myra",
    hosted: "Included, with fair-use limits on AI",
    own: "Your own price feed, instrument catalogue and AI API key",
  },
]

export function PricingSection() {
  return (
    <section id="pricing" className="sheet">
      <Wrap className="doc">
        <div className="intro">
          <h2>Free during launch, and free to self-host.</h2>
          <p className="lede">
            An optional paid subscription will come later to cover market data,
            AI and servers. No price is set, and you won’t be charged unless you
            agree to it.
          </p>
        </div>

        <table className="tt fares">
          <thead>
            <tr>
              <td />
              <th scope="col">Sverto.com</th>
              <th scope="col">Self-hosted</th>
            </tr>
          </thead>
          <tbody>
            {FARES.map((fare) => (
              <tr key={fare.row} data-strong={fare.strong ? "" : undefined}>
                <th scope="row">{fare.row}</th>
                <td>{fare.hosted}</td>
                <td>{fare.own}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td />
              <td>
                <ButtonLink href={appUrl("/signup")}>
                  Get started free
                </ButtonLink>
              </td>
              <td>
                <ButtonLink href={LANDING_SOURCE_URL} tone="outline" external>
                  Read the source
                </ButtonLink>
              </td>
            </tr>
          </tfoot>
        </table>
      </Wrap>
    </section>
  )
}
