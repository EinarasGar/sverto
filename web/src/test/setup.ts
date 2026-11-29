import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(() => {
  cleanup()
})

// jsdom implements none of these; ui-sdk popups, scroll areas and virtualised lists need them.
// Assigned rather than vi.stubGlobal'd: tests that call vi.unstubAllGlobals would drop a stub.
if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
}

Element.prototype.getAnimations ??= () => []

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

Element.prototype.scrollTo ??= () => {}

if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

// jsdom hides every [popover]; an open ui-sdk popup must be visible to queries.
const popoverStyle = document.createElement("style")
popoverStyle.textContent = "[popover][data-open] { display: block !important }"
document.head.append(popoverStyle)
