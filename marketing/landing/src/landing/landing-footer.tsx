import { COMPANY } from "./company"
import { isExternalTarget, LANDING_FOOTER_GROUPS } from "./links"
import { Mark, Wrap } from "./ui"

export function LandingFooter({ updated }: { updated?: string }) {
  return (
    <footer className="foot">
      <Wrap>
        <div className="foot__groups">
          <div className="foot__brand">
            <p className="brand">
              <Mark />
              Sverto
            </p>
            <p>
              An open-source personal finance app and net worth tracker:
              spending and investing in one multi-currency ledger. Built in the
              EU.
            </p>
          </div>
          {LANDING_FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="foot__title">{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.target}
                      {...(isExternalTarget(link.target)
                        ? { target: "_blank", rel: "noopener" }
                        : {})}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="foot__legal">
          <p>
            Sverto is not a bank, a broker or an investment adviser, and nothing
            here is financial or tax advice. Bank and broker data comes from
            Open Banking, the Trading 212 API and your own imports. Market
            prices are end-of-day.
          </p>
          <p>
            {COMPANY.name}, a {COMPANY.legalForm} · Company code {COMPANY.code}{" "}
            · {COMPANY.address} · Data about the company is held in the{" "}
            {COMPANY.register} ·{" "}
            <a href={`mailto:${COMPANY.contactEmail}`}>
              {COMPANY.contactEmail}
            </a>
          </p>
          <p>
            © 2026 {COMPANY.name}
            {updated ? <> · Page updated {updated}</> : null}
          </p>
        </div>
      </Wrap>
    </footer>
  )
}
