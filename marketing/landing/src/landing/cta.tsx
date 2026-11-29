import { appUrl } from "./app-url"
import {
  LANDING_APP_STORE_URL,
  LANDING_GOOGLE_PLAY_URL,
  LANDING_SOURCE_URL,
} from "./links"
import { ArrowLink, ButtonLink } from "./ui"

export function StartFreeLink() {
  return <ButtonLink href={appUrl("/signup")}>Get started free</ButtonLink>
}

export function SourceLink() {
  return (
    <ArrowLink href={LANDING_SOURCE_URL} external>
      Read the source
    </ArrowLink>
  )
}

const STORE_BADGES = [
  {
    href: LANDING_APP_STORE_URL,
    src: "/badges/app-store.svg",
    alt: "Download on the App Store",
    width: 132,
  },
  {
    href: LANDING_GOOGLE_PLAY_URL,
    src: "/badges/google-play.svg",
    alt: "Get it on Google Play",
    width: 149,
  },
]

export function StoreBadges() {
  return (
    <div className="badges">
      {STORE_BADGES.map((badge) => (
        <a key={badge.href} href={badge.href} target="_blank" rel="noopener">
          <img
            src={badge.src}
            alt={badge.alt}
            width={badge.width}
            height={44}
          />
        </a>
      ))}
    </div>
  )
}
