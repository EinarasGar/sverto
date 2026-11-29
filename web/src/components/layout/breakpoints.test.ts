import { renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { stubViewport } from "@/test/viewport"

import { useShellWidth } from "./breakpoints"

describe("useShellWidth", () => {
  it("tracks the viewport across every breakpoint", () => {
    const resize = stubViewport(1440)
    const { result } = renderHook(() => useShellWidth())
    expect(result.current).toBe("full")

    resize(1100)
    expect(result.current).toBe("tight")

    resize(820)
    expect(result.current).toBe("stacked")

    resize(390)
    expect(result.current).toBe("phone")
  })
})
