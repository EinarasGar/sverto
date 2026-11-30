import { useState, type MouseEvent } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"

import type { IdentifiableApiToken } from "@/api"
import { useUserId } from "@/auth"
import { resolveApiUrl } from "@/lib/api"
import { formatDateStamp } from "@/lib/format"
import { CopyButton } from "@/components/ai-elements"
import { ConfirmDialog, PageHeader, Row, Stack } from "@/components/primitives"
import { EmptyState } from "@/components/states"

import {
  useApiTokensSuspense,
  useCreateApiToken,
  useRevokeApiToken,
} from "./api"
import { SettingsBoundary } from "./settings-boundary"
import { useDialogTarget } from "./use-dialog-target"

const MAX_NAME_LENGTH = 100

function NewTokenDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const create = useCreateApiToken(useUserId())
  const [name, setName] = useState("")
  const [secret, setSecret] = useState<string | null>(null)

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    if (name.trim() === "") return undefined
    return create
      .mutateAsync({ name: name.trim() })
      .then((token) => {
        setSecret(token.secret)
      })
      .catch(() => undefined)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(next) => {
        if (next) return
        setSecret(null)
        create.reset()
      }}
      dismissible={!create.isPending}
    >
      <DialogBackdrop />
      <DialogContent>
        {secret === null ? (
          <>
            <DialogTitle>New token</DialogTitle>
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
                <FieldLabel>Name</FieldLabel>
                <Input
                  value={name}
                  onValueChange={setName}
                  maxLength={MAX_NAME_LENGTH}
                  autoComplete="off"
                />
              </Field>
              <Row justify="end" wrap>
                <DialogClose disabled={create.isPending}>Cancel</DialogClose>
                <Button
                  type="submit"
                  data-variant="solid"
                  disabled={name.trim() === ""}
                  onClick={submit}
                >
                  Create
                </Button>
              </Row>
            </Stack>
          </>
        ) : (
          <>
            <DialogTitle>Copy your token</DialogTitle>
            <DialogDescription>
              You won't be able to see it again.
            </DialogDescription>
            <Stack>
              <Input
                data-kind="token-secret"
                aria-label="API token"
                value={secret}
                readOnly
              />
              <Row justify="end" wrap>
                <CopyButton value={secret} label="Copy" />
                <DialogClose data-variant="solid">Done</DialogClose>
              </Row>
            </Stack>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function TokenRows() {
  const userId = useUserId()
  const tokens = useApiTokensSuspense(userId)
  const revoke = useRevokeApiToken(userId)
  const pending = useDialogTarget<IdentifiableApiToken>()

  if (tokens.length === 0) {
    return <EmptyState headline="No API tokens." headingLevel="none" />
  }

  return (
    <>
      <ul data-slot="item-rows">
        {tokens.map((token) => (
          <li key={token.id}>
            <div data-slot="item">
              <div data-slot="item-content">
                <div data-slot="item-title">{token.name}</div>
                <p data-slot="item-description">
                  Created{" "}
                  {formatDateStamp(token.created_at, { year: "always" })}
                </p>
              </div>
              <div data-slot="item-actions">
                <Button
                  data-size="sm"
                  data-variant="destructive"
                  onClick={() => {
                    pending.show(token)
                  }}
                >
                  Revoke
                  <span data-slot="visually-hidden"> {token.name}</span>
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={pending.open}
        onOpenChange={pending.setOpen}
        title={`Revoke “${pending.target?.name ?? ""}”?`}
        description="Anything using this token will stop working."
        confirmLabel="Revoke"
        onConfirm={() => {
          const target = pending.target
          if (target === null) return undefined
          return revoke
            .mutateAsync({ tokenId: target.id })
            .catch(() => undefined)
        }}
      />
    </>
  )
}

export function ApiTokensSection() {
  const newToken = useDialogTarget<null>()
  const mcpUrl = resolveApiUrl("/mcp")

  return (
    <Stack gap={8}>
      <PageHeader
        title="API tokens"
        description="For scripts and AI agents that use your Sverto data."
        actions={
          <Button
            data-variant="solid"
            onClick={() => {
              newToken.show(null)
            }}
          >
            New token
          </Button>
        }
      />
      <div data-slot="settings-card">
        <ul data-slot="item-rows">
          <li>
            <div data-slot="item">
              <div data-slot="item-content">
                <div data-slot="item-title">MCP server URL</div>
                <p data-slot="item-description">{mcpUrl}</p>
              </div>
              <div data-slot="item-actions">
                <CopyButton value={mcpUrl} label="Copy" />
              </div>
            </div>
          </li>
        </ul>
      </div>
      <div data-slot="settings-card">
        <SettingsBoundary
          loading="Loading API tokens"
          failed="Your API tokens could not be loaded"
        >
          <TokenRows />
        </SettingsBoundary>
      </div>
      {newToken.version === 0 ? null : (
        <NewTokenDialog
          key={newToken.version}
          open={newToken.open}
          onOpenChange={newToken.setOpen}
        />
      )}
    </Stack>
  )
}
