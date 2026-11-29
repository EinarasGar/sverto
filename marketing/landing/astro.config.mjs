// @ts-check
import { defineConfig } from "astro/config"

import react from "@astrojs/react"

import sitemap from "@astrojs/sitemap"

const siteUrl = process.env.PUBLIC_SITE_URL
if (!siteUrl) {
  throw new Error(
    'PUBLIC_SITE_URL is missing — canonical URLs and the sitemap are built from it. Use "make landing-run" or "make landing-build".'
  )
}

// https://astro.build/config
export default defineConfig({
  site: siteUrl,
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "always" },
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.endsWith("/404/"),
      serialize: (item) => ({ ...item, lastmod: new Date().toISOString() }),
    }),
  ],
})
