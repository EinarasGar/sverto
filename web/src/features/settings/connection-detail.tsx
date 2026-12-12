import { useState, type MouseEvent } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuItemIndicator,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import { CheckIcon, EllipsisIcon } from "lucide-react"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"

import type { ConnectorImportFrom } from "@/api"
import { useUserId } from "@/auth"
import { countOf, formatDateStamp, formatMoney } from "@/lib/format"
import type { AccountId, ConnectionId } from "@/lib/query"
import { useShellWidth } from "@/components/layout/breakpoints"
import {
  ConfirmDialog,
  DataTable,
  DescriptionList,
  EntityPicker,
  PageHeader,
  PageHeaderBackLink,
  Row,
  Stack,
  STATUS_WORDS,
  toast,
  type PickerOption,
} from "@/components/primitives"
import { EmptyState } from "@/components/states"
import type { AccountConnector } from "@/features/accounts/api"
import { useAccountsSuspense } from "@/features/accounts/api"
import { DateField } from "@/features/transactions/editor/fields"

import type { ConnectionSummary, ProviderAccountRef } from "./api"
import {
  useConnectionsSuspense,
  useCreateBindings,
  useCreateConnectorImport,
  useDeleteBinding,
  useProviderAccountsSuspense,
  useRevokeConnection,
  useSyncBinding,
  useUpdateBinding,
} from "./api"
import {
  connectionBadgeVariant,
  connectionStatusLabel,
  consentLabel,
  lastSyncLabel,
} from "./presentation"
import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"
import { useDialogTarget } from "./use-dialog-target"

type ImportFromKind = ConnectorImportFrom["kind"]

const IMPORT_FROM_OPTIONS: readonly { value: ImportFromKind; label: string }[] =
  [
    { value: "after_last_entry", label: "After my last transaction" },
    { value: "all", label: "All available" },
    { value: "date", label: "From a date" },
  ]

function isImportFromKind(value: string | null): value is ImportFromKind {
  return IMPORT_FROM_OPTIONS.some((option) => option.value === value)
}

type AccountRow =
  | {
      readonly kind: "listed"
      readonly key: string
      readonly account: ProviderAccountRef
      readonly binding: AccountConnector | undefined
    }
  | {
      readonly kind: "orphan"
      readonly key: string
      readonly binding: AccountConnector
    }

interface UnlinkTarget {
  readonly binding: AccountConnector
  readonly providerAccountName: string
  readonly accountName: string
}

type Targets = Readonly<Record<string, AccountId | null>>

function providerAccountMeta(account: ProviderAccountRef): string {
  return [
    account.currency,
    account.accountNumberLast4 === null
      ? null
      : `••${account.accountNumberLast4}`,
    account.balance === null
      ? null
      : formatMoney(account.balance.amount, {
          currency: account.balance.currency,
        }),
    account.history === "fetching" ? "Fetching history…" : null,
    account.history === "failed" ? "History could not be fetched" : null,
  ]
    .filter((part): part is string => part !== null && part !== "")
    .join(" · ")
}

function LinkForm({
  connection,
  unlinked,
  accountOptions,
  targets,
  onTargetChange,
}: {
  connection: ConnectionSummary
  unlinked: readonly ProviderAccountRef[]
  accountOptions: readonly PickerOption[]
  targets: Targets
  onTargetChange: (
    providerAccountId: string,
    accountId: AccountId | null
  ) => void
}) {
  const userId = useUserId()
  const navigate = useNavigate()
  const phone = useShellWidth() === "phone"
  const createImport = useCreateConnectorImport(userId)
  const createBindings = useCreateBindings(userId)
  const [kind, setKind] = useState<ImportFromKind>("after_last_entry")
  const [date, setDate] = useState("")
  const pending = createImport.isPending || createBindings.isPending
  const verb = connection.linksByImport ? "Import" : "Link"
  const chosen = unlinked.flatMap((account) => {
    const accountId = targets[account.providerAccountId] ?? null
    return accountId === null
      ? []
      : [{ providerAccountId: account.providerAccountId, accountId }]
  })
  const ready = chosen.length > 0 && (kind !== "date" || date !== "")

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    if (!ready) return undefined
    const importFrom = (
      kind === "date" ? { kind, date } : { kind }
    ) as ConnectorImportFrom
    const variables = {
      connectionId: connection.connectionId,
      accounts: chosen,
      importFrom,
    }
    if (!connection.linksByImport) {
      return createBindings
        .mutateAsync(variables)
        .then(() => {
          toast.add({
            type: "success",
            title: `${countOf(chosen.length, "account")} linked`,
          })
        })
        .catch(() => undefined)
    }
    return createImport
      .mutateAsync(variables)
      .then((sessionId) =>
        navigate({ to: "/imports/$sessionId", params: { sessionId } })
      )
      .catch(() => undefined)
  }

  return (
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
      {unlinked.map((account) => (
        <Field key={account.providerAccountId} disabled={pending}>
          <FieldLabel>Sverto account for {account.displayName}</FieldLabel>
          <EntityPicker
            value={targets[account.providerAccountId] ?? null}
            onValueChange={(accountId) => {
              onTargetChange(account.providerAccountId, accountId)
            }}
            options={accountOptions}
            placeholder="Search accounts"
            disabled={pending}
          />
        </Field>
      ))}
      <Field disabled={pending}>
        <FieldLabel>
          {connection.linksByImport ? "Import" : "Sync"} transactions
        </FieldLabel>
        <SegmentedControl
          orientation={phone ? "vertical" : "horizontal"}
          value={kind}
          onValueChange={(next) => {
            if (isImportFromKind(next)) setKind(next)
          }}
        >
          <SegmentedControlIndicator />
          {IMPORT_FROM_OPTIONS.map((option) => (
            <SegmentedControlItem key={option.value} value={option.value}>
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Field>
      {kind === "date" ? (
        <DateField
          label="From date"
          value={date}
          onValueChange={setDate}
          disabled={pending}
          required
        />
      ) : null}
      <Row>
        <Button
          type="submit"
          data-variant="solid"
          disabled={!ready}
          onClick={submit}
        >
          {chosen.length === 0
            ? `${verb} accounts`
            : `${verb} ${countOf(chosen.length, "account")}`}
        </Button>
      </Row>
    </Stack>
  )
}

function AccountsTable({ connection }: { connection: ConnectionSummary }) {
  const userId = useUserId()
  const phone = useShellWidth() === "phone"
  const providerAccounts = useProviderAccountsSuspense(
    userId,
    connection.connectionId
  )
  const accounts = useAccountsSuspense(userId)
  const update = useUpdateBinding(userId)
  const sync = useSyncBinding(userId)
  const remove = useDeleteBinding(userId)
  const unlink = useDialogTarget<UnlinkTarget>()
  const [targets, setTargets] = useState<Targets>({})

  const bindingByProviderAccount = new Map(
    connection.bindings.map((binding) => [binding.providerAccountId, binding])
  )
  const listedIds = new Set(
    providerAccounts.map((account) => account.providerAccountId)
  )
  const rows: AccountRow[] = [
    ...providerAccounts.map((account): AccountRow => ({
      kind: "listed",
      key: account.providerAccountId,
      account,
      binding: bindingByProviderAccount.get(account.providerAccountId),
    })),
    ...connection.bindings
      .filter((binding) => !listedIds.has(binding.providerAccountId))
      .map((binding): AccountRow => ({
        kind: "orphan",
        key: binding.bindingId,
        binding,
      })),
  ]
  const unlinked = providerAccounts.filter(
    (account) => !bindingByProviderAccount.has(account.providerAccountId)
  )

  const nameOf = (row: AccountRow) =>
    row.kind === "listed"
      ? row.account.displayName
      : row.binding.providerAccountId
  const accountNameOf = (binding: AccountConnector) =>
    accounts.byId[binding.accountId]?.name ?? "Account not in your list"
  const updating = (binding: AccountConnector) =>
    update.isPending && update.variables.bindingId === binding.bindingId
  const setPostDirectly = (binding: AccountConnector, checked: boolean) => {
    update.mutate({
      bindingId: binding.bindingId,
      paused: binding.status === "paused",
      writesPostDirectly: checked,
    })
  }
  const syncNow = (binding: AccountConnector) =>
    sync.mutateAsync({ bindingId: binding.bindingId }).catch(() => undefined)
  return (
    <Stack gap={6}>
      <DataTable<AccountRow>
        caption={`Accounts at ${connection.providerLabel}`}
        rows={rows}
        rowKey={(row) => row.key}
        columns={[
          {
            id: "provider",
            header: "Provider account",
            rowHeader: true,
            cell: (row) => {
              if (row.kind === "orphan") {
                return `No longer listed by ${connection.providerLabel}`
              }
              const meta = providerAccountMeta(row.account)
              return (
                <Stack gap={1}>
                  <span>{row.account.displayName}</span>
                  {meta === "" ? null : <span>{meta}</span>}
                </Stack>
              )
            },
          },
          {
            id: "status",
            header: "Status",
            cell: (row) =>
              row.binding === undefined
                ? STATUS_WORDS.notLinked
                : STATUS_WORDS[row.binding.statusWord],
          },
          {
            id: "synced",
            header: "Last sync",
            showFrom: "stacked",
            cell: (row) => lastSyncLabel(row.binding?.lastSyncAt ?? null),
          },
          {
            id: "account",
            header: "Sverto account",
            cell: (row) =>
              row.binding === undefined ? null : accountNameOf(row.binding),
          },
          {
            id: "direct",
            header: "Post without review",
            showFrom: "stacked",
            cell: (row) => {
              const binding = row.binding
              if (binding === undefined || binding.status === "pending") {
                return null
              }
              return (
                <Switch
                  aria-label={`Post ${nameOf(row)} without review`}
                  checked={binding.writesPostDirectly}
                  disabled={updating(binding)}
                  onCheckedChange={(checked) => {
                    setPostDirectly(binding, checked)
                  }}
                >
                  <SwitchThumb />
                </Switch>
              )
            },
          },
          {
            id: "actions",
            header: <span data-slot="visually-hidden">Actions</span>,
            cell: (row) => {
              const binding = row.binding
              if (binding === undefined) return null
              if (binding.status === "pending") {
                return binding.importSessionId === null ? null : (
                  <Link
                    to="/imports/$sessionId"
                    params={{ sessionId: binding.importSessionId }}
                  >
                    Open import
                  </Link>
                )
              }
              const menu = (
                <Menu>
                  <MenuTrigger aria-label={`More for ${nameOf(row)}`}>
                    <EllipsisIcon aria-hidden />
                  </MenuTrigger>
                  <MenuContent>
                    {phone ? (
                      <>
                        <MenuItem onSelect={() => syncNow(binding)}>
                          Sync now
                        </MenuItem>
                        <MenuCheckboxItem
                          value="post-without-review"
                          checked={binding.writesPostDirectly}
                          disabled={updating(binding)}
                          onCheckedChange={(checked) => {
                            setPostDirectly(binding, checked)
                          }}
                        >
                          <MenuItemIndicator>
                            <CheckIcon />
                          </MenuItemIndicator>
                          Post without review
                        </MenuCheckboxItem>
                      </>
                    ) : null}
                    <MenuItem
                      disabled={updating(binding)}
                      onSelect={() =>
                        update
                          .mutateAsync({
                            bindingId: binding.bindingId,
                            paused: binding.status !== "paused",
                            writesPostDirectly: binding.writesPostDirectly,
                          })
                          .catch(() => undefined)
                      }
                    >
                      {binding.status === "paused"
                        ? "Resume sync"
                        : "Pause sync"}
                    </MenuItem>
                    <MenuItem
                      onSelect={() => {
                        unlink.show({
                          binding,
                          providerAccountName: nameOf(row),
                          accountName: accountNameOf(binding),
                        })
                      }}
                    >
                      Unlink account
                    </MenuItem>
                  </MenuContent>
                </Menu>
              )
              if (phone) return menu
              return (
                <Row>
                  <Button onClick={() => syncNow(binding)}>
                    Sync now
                    <span data-slot="visually-hidden"> {nameOf(row)}</span>
                  </Button>
                  {menu}
                </Row>
              )
            },
          },
        ]}
      />
      {unlinked.length > 0 ? (
        <div data-slot="settings-card" data-padded>
          <LinkForm
            connection={connection}
            unlinked={unlinked}
            accountOptions={accounts.accounts
              .filter((account) => !account.hidden)
              .map((account) => ({
                value: account.accountId,
                label: account.name,
                ...(account.accountTypeName === null
                  ? {}
                  : { subLabel: account.accountTypeName }),
              }))}
            targets={targets}
            onTargetChange={(providerAccountId, accountId) => {
              setTargets((previous) => ({
                ...previous,
                [providerAccountId]: accountId,
              }))
            }}
          />
        </div>
      ) : null}
      <ConfirmDialog
        open={unlink.open}
        onOpenChange={unlink.setOpen}
        title={`Unlink ${unlink.target?.providerAccountName ?? ""}?`}
        description={`Sverto stops syncing it into ${unlink.target?.accountName ?? ""}. This cannot be undone.`}
        confirmLabel="Unlink account"
        onConfirm={() => {
          const target = unlink.target
          if (target === null) return undefined
          return remove
            .mutateAsync({ bindingId: target.binding.bindingId })
            .then(() => {
              toast.add({
                type: "success",
                title: `${target.providerAccountName} unlinked`,
              })
            })
            .catch(() => undefined)
        }}
      />
    </Stack>
  )
}

function ConnectionBody({ connectionId }: { connectionId: ConnectionId }) {
  const userId = useUserId()
  const connections = useConnectionsSuspense(userId)
  const revoke = useRevokeConnection(userId)
  const navigate = useNavigate()
  const connection = connections.byId[connectionId]
  const toConnections = () =>
    navigate({ to: "/settings", search: { section: "connections" } })

  if (connection === undefined) {
    return (
      <EmptyState
        headline="Connection not found"
        actions={[
          {
            label: "Back to connections",
            onClick: () => {
              void toConnections()
            },
          },
        ]}
      />
    )
  }

  const provider = connection.providerLabel

  return (
    <Stack gap={8} render={<div data-kind="connection" />}>
      <PageHeader
        back={
          <PageHeaderBackLink
            render={<Link to="/settings" search={{ section: "connections" }} />}
          >
            Connections
          </PageHeaderBackLink>
        }
        title={provider}
        actions={
          connection.status === "revoked" ? undefined : (
            <ConfirmDialog
              trigger={
                <Button data-variant="destructive">Revoke access</Button>
              }
              title={`Revoke access to ${provider}?`}
              description="Sverto deletes the access it holds and stops syncing every account linked to it. This cannot be undone."
              confirmLabel="Revoke access"
              onConfirm={async () => {
                await revoke.mutateAsync({ connectionId })
                toast.add({
                  type: "success",
                  title: `Access to ${provider} revoked`,
                })
                await toConnections()
              }}
            />
          )
        }
      />
      <SettingsGroup title="Details">
        <div data-slot="settings-card" data-padded>
          <DescriptionList
            items={[
              {
                id: "status",
                term: "Status",
                details: (
                  <span
                    data-slot="badge"
                    data-variant={connectionBadgeVariant(connection.status)}
                  >
                    {connectionStatusLabel(connection.status)}
                  </span>
                ),
              },
              {
                id: "connected",
                term: "Connected",
                details: formatDateStamp(connection.createdAt, {
                  year: "always",
                }),
              },
              {
                id: "synced",
                term: "Last sync",
                details: lastSyncLabel(connection.lastSyncAt),
              },
              ...(connection.consentExpiresAt === null
                ? []
                : [
                    {
                      id: "consent",
                      term: "Consent",
                      details: consentLabel(connection.consentExpiresAt),
                    },
                  ]),
            ]}
          />
        </div>
      </SettingsGroup>
      <SettingsGroup title="Accounts">
        <SettingsBoundary
          loading={`Loading accounts from ${provider}`}
          failed="The provider's accounts could not be loaded"
        >
          <AccountsTable connection={connection} />
        </SettingsBoundary>
      </SettingsGroup>
    </Stack>
  )
}

export function ConnectionDetail({
  connectionId,
}: {
  connectionId: ConnectionId
}) {
  return (
    <SettingsBoundary
      loading="Loading connection"
      failed="Your connections could not be loaded"
      headingLevel={2}
    >
      <ConnectionBody connectionId={connectionId} />
    </SettingsBoundary>
  )
}
