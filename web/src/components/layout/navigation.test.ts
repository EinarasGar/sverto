import { describe, expect, it } from "vitest"

import {
  DESTINATIONS,
  destinationFor,
  isDestinationActive,
  navBadgeText,
  titleForPathname,
} from "./navigation"

describe("navigation model", () => {
  it("matches the dashboard only on an exact path", () => {
    const dashboard = DESTINATIONS.find((item) => item.id === "dashboard")!
    expect(isDestinationActive(dashboard, "/")).toBe(true)
    expect(isDestinationActive(dashboard, "/transactions")).toBe(false)
  })

  it("keeps a section active on its child paths", () => {
    const accounts = DESTINATIONS.find((item) => item.id === "accounts")!
    expect(isDestinationActive(accounts, "/accounts")).toBe(true)
    expect(isDestinationActive(accounts, "/accounts/abc")).toBe(true)
    expect(isDestinationActive(accounts, "/accounts-archive")).toBe(false)
  })

  it("resolves one destination per path", () => {
    expect(destinationFor("/")?.id).toBe("dashboard")
    expect(destinationFor("/transactions")?.id).toBe("transactions")
    expect(destinationFor("/settings/categories")?.id).toBe("settings")
    expect(destinationFor("/properties/abc")?.id).toBe("accounts")
    expect(destinationFor("/nope")).toBeUndefined()
  })

  it("derives the document title from the same model the nav uses", () => {
    expect(titleForPathname("/portfolio")).toBe("Portfolio · Sverto")
    expect(titleForPathname("/nope")).toBe("Sverto")
  })

  it("caps the badge text", () => {
    expect(navBadgeText(4)).toBe("4")
    expect(navBadgeText(120)).toBe("99+")
  })
})
