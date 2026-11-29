import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"

import { ManageProfile, useAuth, useAuthMe } from "@/auth"
import { env } from "@/lib/env"
import { PageHeader, Stack } from "@/components/primitives"
import { isTheme, THEME_OPTIONS, useTheme } from "@/components/theme-provider"

import { BaseCurrencyList } from "./base-currency-list"
import { DeleteAccountDialog } from "./delete-account-dialog"
import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"

function ThemeRow() {
  const { theme, setTheme } = useTheme()
  return (
    <li>
      <div data-slot="item">
        <div data-slot="item-content">
          <div data-slot="item-title">Theme</div>
          <p data-slot="item-description">
            Applies on this device only. System follows your device's setting.
          </p>
        </div>
        <div data-slot="item-actions">
          <SegmentedControl
            aria-label="Theme"
            value={theme}
            onValueChange={(next) => {
              if (isTheme(next)) setTheme(next)
            }}
          >
            <SegmentedControlIndicator />
            {THEME_OPTIONS.map((option) => (
              <SegmentedControlItem key={option.value} value={option.value}>
                {option.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </div>
    </li>
  )
}

function AccountGroups() {
  const { isAuthenticated, signOut } = useAuth()
  const me = useAuthMe(isAuthenticated)
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const username = me.data?.user_metadata?.username ?? null

  return (
    <>
      <SettingsGroup title="Account">
        <div data-slot="settings-card">
          <ul data-slot="item-rows">
            <li>
              <div data-slot="item">
                <div data-slot="item-content">
                  <div data-slot="item-title">
                    {username === null
                      ? "Signed in"
                      : `Signed in as ${username}`}
                  </div>
                  <ManageProfile>
                    {(manage) =>
                      manage === null ? null : (
                        <p data-slot="item-description">
                          Change your name, email, password and sign-in methods.
                        </p>
                      )
                    }
                  </ManageProfile>
                </div>
                <ManageProfile>
                  {(manage) =>
                    manage === null ? null : (
                      <div data-slot="item-actions">
                        <Button data-size="sm" onClick={manage}>
                          Manage profile
                        </Button>
                      </div>
                    )
                  }
                </ManageProfile>
              </div>
            </li>
            <li>
              <div data-slot="item">
                <div data-slot="item-content">
                  <div data-slot="item-title">Sign out</div>
                  <p data-slot="item-description">
                    Ends this session on this device. Nothing in your data
                    changes.
                  </p>
                </div>
                <div data-slot="item-actions">
                  <Button
                    data-size="sm"
                    onClick={async () => {
                      await signOut()
                      await navigate({ to: "/login" })
                    }}
                  >
                    Sign out
                  </Button>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </SettingsGroup>
      <SettingsGroup title="Danger zone">
        <div data-slot="settings-card">
          <ul data-slot="item-rows">
            <li>
              <div data-slot="item">
                <div data-slot="item-content">
                  <div data-slot="item-title">Delete your account</div>
                  <p data-slot="item-description">
                    Permanently erases your account and everything in it:
                    accounts, transactions, custom assets, your categories, Myra
                    chats, connections and uploaded files. This cannot be
                    undone.
                  </p>
                </div>
                <div data-slot="item-actions">
                  <Button
                    data-size="sm"
                    data-variant="destructive"
                    onClick={() => {
                      setDeleting(true)
                    }}
                  >
                    Delete account
                  </Button>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </SettingsGroup>
      <DeleteAccountDialog
        username={username}
        open={deleting}
        onOpenChange={setDeleting}
      />
    </>
  )
}

export function GeneralSection() {
  return (
    <Stack gap={8}>
      <PageHeader
        title="General"
        description="Your base currency, appearance and account."
      />
      <SettingsGroup title="Base currency" note="Every total is shown in it">
        <div data-slot="settings-card" data-kind="currency-list">
          <SettingsBoundary
            loading="Loading currencies"
            failed="Currencies could not be loaded"
          >
            <BaseCurrencyList />
          </SettingsBoundary>
          <p data-slot="settings-card-footer">
            Accounts keep their own currencies. This only changes the currency
            your totals are converted into, and you can switch back at any time.
          </p>
        </div>
      </SettingsGroup>
      <SettingsGroup title="Appearance">
        <div data-slot="settings-card">
          <ul data-slot="item-rows">
            <ThemeRow />
          </ul>
        </div>
      </SettingsGroup>
      {env.authProvider === "noauth" ? null : <AccountGroups />}
    </Stack>
  )
}
