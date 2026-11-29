import { useState, type MouseEvent } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

import { useUserId } from "@/auth"
import { EntityPicker, Row, Stack } from "@/components/primitives"
import { ErrorState } from "@/components/states"

import type { ProviderCatalogueEntry } from "./api"
import { useAspsps, useCreateConnection, useStartOauthSession } from "./api"
import { stashPendingOauth } from "./pending-oauth"

const COUNTRIES: { value: string; label: string }[] = [
  { value: "DK", label: "Denmark" },
  { value: "EE", label: "Estonia" },
  { value: "FI", label: "Finland" },
  { value: "FR", label: "France" },
  { value: "DE", label: "Germany" },
  { value: "LV", label: "Latvia" },
  { value: "LT", label: "Lithuania" },
  { value: "NL", label: "Netherlands" },
  { value: "NO", label: "Norway" },
  { value: "SE", label: "Sweden" },
  { value: "GB", label: "United Kingdom" },
]

export function EnableBankingDialog({
  provider,
  open,
  onOpenChange,
}: {
  provider: ProviderCatalogueEntry
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const create = useCreateConnection(userId)
  const startOauth = useStartOauthSession(userId)
  const [country, setCountry] = useState<string | null>(null)
  const [bankName, setBankName] = useState<string | null>(null)
  const aspsps = useAspsps(userId, provider.kind, country)
  const pending = create.isPending || startOauth.isPending

  const connect = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    if (bankName === null) return undefined
    return create
      .mutateAsync({ providerKind: provider.kind })
      .then(async (connectionId) => {
        const session = await startOauth.mutateAsync({
          connectionId,
          bankName,
          bankCountry: country ?? undefined,
        })
        stashPendingOauth({
          connectionId,
          sessionId: session.sessionId,
          state: session.state,
        })
        window.location.assign(session.authUrl)
      })
      .catch(() => undefined)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} dismissible={!pending}>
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
          <Field disabled={pending}>
            <FieldLabel>Country</FieldLabel>
            <Select<string>
              value={country}
              onValueChange={(next) => {
                setCountry(next)
                setBankName(null)
              }}
              items={COUNTRIES}
              placeholder="Choose a country"
            >
              <SelectTrigger>
                <SelectValue />
                <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                    <SelectItemIndicator>
                      <CheckIcon className="pointer-events-none" />
                    </SelectItemIndicator>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {aspsps.isError ? (
            <ErrorState
              headline="The list of banks could not be loaded"
              headingLevel="none"
              actions={[
                {
                  label: "Try again",
                  onClick: () => {
                    void aspsps.refetch()
                  },
                },
              ]}
            />
          ) : (
            <Field disabled={pending || country === null || aspsps.isPending}>
              <FieldLabel>Bank</FieldLabel>
              <EntityPicker
                key={country ?? ""}
                value={bankName}
                onValueChange={setBankName}
                options={(aspsps.data ?? []).map((aspsp) => ({
                  value: aspsp.name,
                  label: aspsp.name,
                }))}
                placeholder="Search banks"
                emptyLabel={
                  aspsps.data?.length === 0
                    ? "No banks found for this country"
                    : "No banks match."
                }
                disabled={pending || country === null || aspsps.isPending}
              />
            </Field>
          )}
          <Row justify="end" wrap>
            <DialogClose disabled={pending}>Cancel</DialogClose>
            <Button
              type="submit"
              data-variant="solid"
              disabled={bankName === null}
              onClick={connect}
            >
              Continue to bank
            </Button>
          </Row>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}
