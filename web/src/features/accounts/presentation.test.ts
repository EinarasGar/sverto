import { describe, expect, it } from "vitest"

import type { AccountConnector } from "./api"
import { connectorNote, maskIdentifier, valuedSum } from "./presentation"

function connector(
  overrides: Partial<AccountConnector> = {}
): AccountConnector {
  return {
    bindingId: "b",
    providerAccountId: "pa",
    connectionId: "c",
    accountId: "a1",
    status: "active",
    statusWord: "active",
    createdAt: 0,
    lastSyncAt: null,
    lastSyncFailed: false,
    lastSyncError: null,
    syncedThrough: null,
    writesPostDirectly: false,
    importSessionId: null,
    ...overrides,
  }
}

describe("connectorNote", () => {
  it("says revoked before anything about the last run", () => {
    expect(
      connectorNote(
        connector({
          status: "revoked",
          statusWord: "needsAttention",
          lastSyncFailed: true,
        })
      )
    ).toBe("Revoked")
  })

  it("says never synced rather than showing an epoch", () => {
    expect(connectorNote(connector())).toBe("Never synced")
  })
})

describe("maskIdentifier", () => {
  it("shows only the last four of an account number", () => {
    expect(maskIdentifier({ kind: "account_number", value: "12345678" })).toBe(
      "•••• 5678"
    )
  })

  it("does not slice a short value into nothing", () => {
    expect(maskIdentifier({ kind: "iban", value: "17" })).toBe("•••• 17")
  })
})

describe("valuedSum", () => {
  it("is empty, not zero, when every holding is rateless", () => {
    expect(valuedSum(0, 2, 2)).toBeNull()
    expect(valuedSum(9.85, 2, 1)).toBe(9.85)
    expect(valuedSum(0, 0, 0)).toBe(0)
  })
})
