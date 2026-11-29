import { appUrl } from "./app-url"
import { LANDING_NAV } from "./links"
import { ButtonLink, Mark, ThemeToggle, Wrap } from "./ui"

export function LandingHeader() {
  return (
    <header className="strip">
      <Wrap className="strip__in">
        <a href="/" className="brand">
          <Mark />
          Sverto
        </a>
        <nav aria-label="Primary" className="strip__nav">
          {LANDING_NAV.map((item) => (
            <a key={item.label} href={item.target}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="strip__actions">
          <ThemeToggle />
          <a href={appUrl("/login")} className="strip__signin">
            Sign in
          </a>
          <ButtonLink href={appUrl("/signup")}>
            Get started<span className="strip__more">&nbsp;free</span>
          </ButtonLink>
          <details className="menu">
            <summary>Menu</summary>
            <nav aria-label="All sections">
              {LANDING_NAV.map((item) => (
                <a key={item.label} href={item.target}>
                  {item.label}
                </a>
              ))}
              <a href="/#faq">Questions</a>
              <a href={appUrl("/login")}>Sign in</a>
              <ThemeToggle labelled />
            </nav>
          </details>
        </div>
      </Wrap>
    </header>
  )
}
