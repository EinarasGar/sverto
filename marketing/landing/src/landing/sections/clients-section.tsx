import iosDarkSmall from "../../assets/shots/ios-dark-320.webp?url"
import iosDarkLarge from "../../assets/shots/ios-dark-640.webp?url"
import iosSmall from "../../assets/shots/ios-light-320.webp?url"
import iosLarge from "../../assets/shots/ios-light-640.webp?url"
import androidDarkSmall from "../../assets/shots/phone-dark-320.webp?url"
import androidDarkLarge from "../../assets/shots/phone-dark-640.webp?url"
import androidSmall from "../../assets/shots/phone-light-320.webp?url"
import androidLarge from "../../assets/shots/phone-light-640.webp?url"
import webDarkMedium from "../../assets/shots/web-dark-1280.webp?url"
import webDarkLarge from "../../assets/shots/web-dark-1920.webp?url"
import webDarkSmall from "../../assets/shots/web-dark-800.webp?url"
import webMedium from "../../assets/shots/web-light-1280.webp?url"
import webLarge from "../../assets/shots/web-light-1920.webp?url"
import webSmall from "../../assets/shots/web-light-800.webp?url"
import { appUrl } from "../app-url"
import { StoreBadges } from "../cta"
import { ArrowLink, Stop } from "../ui"

type Capture = {
  alt: string
  width: number
  height: number
  sizes: string
  themes: { theme: "light" | "dark"; fallback: string; webp: string }[]
}

const WEB: Capture = {
  alt: "The Sverto web app: net worth over the past year, above a table of investments.",
  width: 1280,
  height: 660,
  sizes: "(min-width: 83.5rem) 71.5rem, 88vw",
  themes: [
    {
      theme: "light",
      fallback: "/shots/web-light.png",
      webp: `${webSmall} 800w, ${webMedium} 1280w, ${webLarge} 1920w`,
    },
    {
      theme: "dark",
      fallback: "/shots/web-dark.png",
      webp: `${webDarkSmall} 800w, ${webDarkMedium} 1280w, ${webDarkLarge} 1920w`,
    },
  ],
}

const PHONE_SIZES = "(min-width: 83.5rem) 15rem, (min-width: 48rem) 18vw, 27vw"

const PHONES: (Capture & { name: string })[] = [
  {
    name: "iPhone",
    alt: "The Sverto iOS app: portfolio value, a one-year chart and a list of holdings.",
    width: 640,
    height: 1391,
    sizes: PHONE_SIZES,
    themes: [
      {
        theme: "light",
        fallback: "/shots/ios-light.png",
        webp: `${iosSmall} 320w, ${iosLarge} 640w`,
      },
      {
        theme: "dark",
        fallback: "/shots/ios-dark.png",
        webp: `${iosDarkSmall} 320w, ${iosDarkLarge} 640w`,
      },
    ],
  },
  {
    name: "Android",
    alt: "The Sverto Android app: net worth, a one-month chart and a list of holdings.",
    width: 640,
    height: 1436,
    sizes: PHONE_SIZES,
    themes: [
      {
        theme: "light",
        fallback: "/shots/phone-light.png",
        webp: `${androidSmall} 320w, ${androidLarge} 640w`,
      },
      {
        theme: "dark",
        fallback: "/shots/phone-dark.png",
        webp: `${androidDarkSmall} 320w, ${androidDarkLarge} 640w`,
      },
    ],
  },
]

function Shot({ capture }: { capture: Capture }) {
  return capture.themes.map((shot) => (
    <picture key={shot.theme} className={`shot--${shot.theme}`}>
      <source type="image/webp" srcSet={shot.webp} sizes={capture.sizes} />
      <img
        src={shot.fallback}
        alt={capture.alt}
        width={capture.width}
        height={capture.height}
        loading="lazy"
        decoding="async"
      />
    </picture>
  ))
}

export function ClientsSection() {
  return (
    <Stop id="apps" title="A net worth tracker on the web, iPhone and Android.">
      <div className="prose">
        <p>
          Sverto runs in the browser and as native iOS and Android apps, all
          showing the same ledger. The phone apps are the quick way to
          photograph a receipt.
        </p>
      </div>

      <div className="get">
        <StoreBadges />
        <ArrowLink href={appUrl("/signup")}>Or start in the browser</ArrowLink>
      </div>

      <figure className="devices">
        <div className="browser">
          <div className="browser__bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <span>{new URL(appUrl("/")).host}</span>
          </div>
          <Shot capture={WEB} />
        </div>

        <div className="handsets">
          {PHONES.map((phone) => (
            <div key={phone.name} className="handset">
              <div className="handset__screen">
                <Shot capture={phone} />
              </div>
              <span className="handset__name">{phone.name}</span>
            </div>
          ))}
        </div>
      </figure>
    </Stop>
  )
}
