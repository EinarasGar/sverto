import { useEffect, useRef, useState, type MouseEvent } from "react"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input"
import {
  ChartCandlestickIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  LandmarkIcon,
  type LucideIcon,
} from "lucide-react"

import { useUserId } from "@/auth"
import { countOf } from "@/lib/format"
import { PageHeader, Row, Stack, toast } from "@/components/primitives"

import type { ProviderCatalogueEntry } from "./api"
import {
  PROVIDER_CATALOGUE,
  useCompleteOauthSession,
  useConnectionsSuspense,
  useCreateConnection,
  useStartOauthSession,
} from "./api"
import { EnableBankingDialog } from "./enable-banking-dialog"
import { takePendingOauth } from "./pending-oauth"
import {
  connectionBadgeVariant,
  connectionStatusLabel,
  lastSyncLabel,
} from "./presentation"
import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"
import { useDialogTarget } from "./use-dialog-target"

function OauthCompletion() {
  const userId = useUserId()
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as {
    oauthState?: string
    oauthCode?: string
    oauthError?: string
  }
  const complete = useCompleteOauthSession(userId)
  const done = useRef(false)

  useEffect(() => {
    if (
      done.current ||
      complete.isPending ||
      search.oauthState === undefined ||
      search.oauthCode === undefined
    ) {
      return
    }
    const pending = takePendingOauth(search.oauthState)
    if (pending === null) return
    done.current = true
    complete.mutate(
      {
        connectionId: pending.connectionId,
        sessionId: pending.sessionId,
        state: search.oauthState,
        code: search.oauthCode,
        error: search.oauthError,
      },
      {
        onSettled: () => {
          void navigate({ to: "/settings", search: { section: "connections" } })
        },
      }
    )
  }, [
    complete,
    navigate,
    search.oauthCode,
    search.oauthError,
    search.oauthState,
  ])

  return null
}

function ApiKeyDialog({
  provider,
  open,
  onOpenChange,
}: {
  provider: ProviderCatalogueEntry
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const create = useCreateConnection(useUserId())
  const [key, setKey] = useState("")

  const connect = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    if (key.trim() === "") return undefined
    return create
      .mutateAsync({ providerKind: provider.kind, credential: key.trim() })
      .then(() => {
        setKey("")
        onOpenChange(false)
        toast.add({ type: "success", title: `${provider.name} connected` })
      })
      .catch(() => undefined)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      dismissible={!create.isPending}
    >
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>Connect {provider.name}</DialogTitle>
        <Stack
          render={
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
              }}
            />
          }
        >
          <Field disabled={create.isPending}>
            <FieldLabel>API key</FieldLabel>
            <PasswordInput
              value={key}
              onValueChange={setKey}
              autoComplete="off"
            >
              <PasswordInputControl />
              <PasswordInputToggle aria-label="Show API key">
                {(state) => (state.visible ? <EyeOffIcon /> : <EyeIcon />)}
              </PasswordInputToggle>
            </PasswordInput>
            <FieldDescription>A read-only key is enough.</FieldDescription>
          </Field>
          <Row justify="end" wrap>
            <DialogClose disabled={create.isPending}>Cancel</DialogClose>
            <Button
              type="submit"
              data-variant="solid"
              disabled={key.trim() === ""}
              onClick={connect}
            >
              Connect
            </Button>
          </Row>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}

const PROVIDER_ICONS: Readonly<Record<string, LucideIcon>> = {
  truelayer: LandmarkIcon,
  enablebanking: LandmarkIcon,
  trading212: ChartCandlestickIcon,
}

function ProviderIcon({ kind }: { kind: string }) {
  const Icon = PROVIDER_ICONS[kind] ?? LandmarkIcon
  return <Icon aria-hidden />
}

function ProviderRows() {
  const userId = useUserId()
  const create = useCreateConnection(userId)
  const startOauth = useStartOauthSession(userId)
  const keyDialog = useDialogTarget<ProviderCatalogueEntry>()
  const bankingDialog = useDialogTarget<ProviderCatalogueEntry>()

  const connect = (provider: ProviderCatalogueEntry) => {
    if (provider.credential === "apiKey") {
      keyDialog.show(provider)
      return undefined
    }
    if (provider.kind === "enablebanking") {
      bankingDialog.show(provider)
      return undefined
    }
    return create
      .mutateAsync({ providerKind: provider.kind })
      .then((connectionId) => startOauth.mutateAsync({ connectionId }))
      .then(({ authUrl }) => {
        window.location.assign(authUrl)
      })
      .catch(() => undefined)
  }

  return (
    <>
      <ul data-slot="item-rows">
        {PROVIDER_CATALOGUE.map((provider) => (
          <li key={provider.kind}>
            <div data-slot="item">
              <div data-slot="item-media" data-variant="icon">
                <ProviderIcon kind={provider.kind} />
              </div>
              <div data-slot="item-content">
                <div data-slot="item-title">{provider.name}</div>
                <p data-slot="item-description">{provider.tagline}</p>
              </div>
              <div data-slot="item-actions">
                <Button data-size="sm" onClick={() => connect(provider)}>
                  Connect
                  <span data-slot="visually-hidden"> {provider.name}</span>
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {keyDialog.target === null ? null : (
        <ApiKeyDialog
          key={`key-${keyDialog.version}`}
          provider={keyDialog.target}
          open={keyDialog.open}
          onOpenChange={keyDialog.setOpen}
        />
      )}
      {bankingDialog.target === null ? null : (
        <EnableBankingDialog
          key={`bank-${bankingDialog.version}`}
          provider={bankingDialog.target}
          open={bankingDialog.open}
          onOpenChange={bankingDialog.setOpen}
        />
      )}
    </>
  )
}

function YourConnections() {
  const connections = useConnectionsSuspense(useUserId())
  if (connections.count === 0) return null

  return (
    <SettingsGroup
      title="Your connections"
      note={countOf(connections.count, "connection")}
    >
      <div data-slot="settings-card">
        <ul data-slot="item-rows">
          {connections.connections.map((connection) => (
            <li key={connection.connectionId}>
              <Link
                to="/settings"
                search={{
                  section: "connections",
                  connection: connection.connectionId,
                }}
                data-slot="item"
              >
                <div data-slot="item-media" data-variant="icon">
                  <ProviderIcon kind={connection.providerKind} />
                </div>
                <div data-slot="item-content">
                  <div data-slot="item-title">
                    {connection.providerLabel}
                    <span data-slot="visually-hidden">, </span>
                    <span
                      data-slot="badge"
                      data-variant={connectionBadgeVariant(connection.status)}
                    >
                      {connectionStatusLabel(connection.status)}
                    </span>
                  </div>
                  <p data-slot="item-description">
                    <span data-slot="visually-hidden">, </span>
                    {countOf(connection.boundCount, "linked account")}
                    {" · "}
                    {lastSyncLabel(connection.lastSyncAt)}
                  </p>
                </div>
                <div data-slot="item-actions">
                  <ChevronRightIcon className="size-4" aria-hidden />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </SettingsGroup>
  )
}

export function ConnectionsSection() {
  return (
    <Stack gap={8}>
      <PageHeader title="Connections" />
      <OauthCompletion />
      <SettingsBoundary
        loading="Loading connections"
        failed="Your connections could not be loaded"
        headingLevel={2}
      >
        <YourConnections />
      </SettingsBoundary>
      <SettingsGroup
        title="Add a connection"
        note="Sync transactions from a bank or broker into your accounts"
      >
        <div data-slot="settings-card">
          <ProviderRows />
        </div>
      </SettingsGroup>
    </Stack>
  )
}
