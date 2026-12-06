import { useId, useMemo, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"

import { useUserId } from "@/auth"
import type { PickerOption } from "@/components/primitives"
import {
  ConfirmDialog,
  EntityPicker,
  Row,
  Stack,
} from "@/components/primitives"
import { normalizeError } from "@/lib/errors"
import type { AssetListing, AssetRef } from "@/lib/domain/refs"
import { assetDisplayName, assetLabel, listingDetail } from "@/lib/domain/refs"

import {
  useAddAssetPair,
  useAssetSearch,
  useDeleteAssetPair,
  useUpdateAssetExchange,
} from "./api"
import { pairAddedToast, pairRemovedToast, sourceSavedToast } from "./toasts"

function assetOption(asset: AssetRef & Partial<AssetListing>): PickerOption {
  const label = assetLabel(asset)
  const name = assetDisplayName(asset)
  const subLabel = listingDetail(name === label ? null : name, asset)
  return {
    value: String(asset.assetId),
    label,
    ...(subLabel === undefined ? {} : { subLabel }),
  }
}

export function AddPairDialog({
  assetId,
  ticker,
  existing,
  onOpenChange,
  onAdded,
}: {
  assetId: number
  ticker: string
  existing: readonly AssetRef[]
  onOpenChange: (open: boolean) => void
  onAdded: (referenceId: number) => void
}) {
  const userId = useUserId()
  const addPair = useAddAssetPair(userId, { suppressGlobalError: true })
  const search = useAssetSearch()
  const pickerId = useId()
  const [selected, setSelected] = useState<AssetRef | null>(null)
  const [issue, setIssue] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // The chosen asset stays first, or a new query would drop it from the options.
  const shown = useMemo<readonly AssetRef[]>(
    () =>
      selected === null
        ? search.assets
        : [
            selected,
            ...search.assets.filter(
              (asset) => asset.assetId !== selected.assetId
            ),
          ],
    [search.assets, selected]
  )

  const alreadyPriced = (reference: AssetRef) =>
    `${ticker} is already priced in ${assetLabel(reference)}.`

  const refuse = (message: string) => {
    setIssue(message)
    document.getElementById(pickerId)?.focus()
  }

  const submit = async () => {
    if (selected === null) return refuse("Choose an asset.")
    if (selected.assetId === assetId) {
      return refuse("An asset cannot be priced in itself.")
    }
    if (existing.some((asset) => asset.assetId === selected.assetId)) {
      return refuse(alreadyPriced(selected))
    }
    setIssue(null)
    setFailure(null)
    setSaving(true)
    try {
      await addPair.mutateAsync({
        assetId,
        body: { reference_id: selected.assetId },
      })
    } catch (error) {
      const normalized = normalizeError(error)
      if (normalized.kind === "conflict") refuse(alreadyPriced(selected))
      else setFailure(normalized.message)
      return
    } finally {
      setSaving(false)
    }
    onOpenChange(false)
    onAdded(selected.assetId)
    pairAddedToast()
  }

  const query = search.query.trim()

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent>
        <form
          data-slot="pricing-asset-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!saving) void submit()
          }}
        >
          <Stack gap={4}>
            <DialogTitle>Add pricing asset</DialogTitle>
            {failure === null ? null : <p role="alert">{failure}</p>}
            <Field invalid={issue === null ? undefined : true}>
              <FieldLabel>Asset</FieldLabel>
              <EntityPicker
                id={pickerId}
                value={selected === null ? null : String(selected.assetId)}
                placeholder="Search assets"
                invalid={issue !== null}
                options={shown.map(assetOption)}
                emptyLabel={
                  query === ""
                    ? "Type a ticker or a name"
                    : `No assets match “${query}”.`
                }
                search={{
                  query: search.query,
                  onQueryChange: search.setQuery,
                  pending: search.pending,
                  hasMore: search.hasMore,
                  onLoadMore: search.loadMore,
                  total: search.total,
                }}
                onValueChange={(next) => {
                  setIssue(null)
                  setSelected(
                    shown.find((asset) => String(asset.assetId) === next) ??
                      null
                  )
                }}
              />
              {issue === null ? (
                <FieldError />
              ) : (
                <FieldError match>{issue}</FieldError>
              )}
            </Field>
            <Row justify="end" wrap>
              <DialogClose>Cancel</DialogClose>
              <Button
                type="submit"
                data-variant="solid"
                disabled={saving}
                focusableWhenDisabled
              >
                Add pricing asset
              </Button>
            </Row>
          </Stack>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeletePairDialog({
  assetId,
  ticker,
  reference,
  open,
  onOpenChange,
  onDeleted,
}: {
  assetId: number
  ticker: string
  reference: AssetRef | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}) {
  const userId = useUserId()
  const deletePair = useDeleteAssetPair(userId)
  const label = reference === null ? "" : assetLabel(reference)

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Remove ${label} as a pricing asset?`}
      description={`Every valuation of ${ticker} entered in ${label} is deleted. This cannot be undone.`}
      confirmLabel={`Remove ${label}`}
      onConfirm={async () => {
        if (reference === null) return
        await deletePair.mutateAsync({
          assetId,
          referenceId: reference.assetId,
        })
        onDeleted()
        pairRemovedToast()
      }}
    />
  )
}

// Where the prices come from: a note kept on the pricing asset. The server keeps 1 to 100
// characters and cannot clear a source once saved.
export function SourceDialog({
  assetId,
  reference,
  source,
  onOpenChange,
}: {
  assetId: number
  reference: AssetRef
  source: string | null
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const update = useUpdateAssetExchange(userId)
  const inputId = useId()
  const [draft, setDraft] = useState(source ?? "")
  const [issue, setIssue] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    const text = draft.trim()
    if (text === "") {
      setIssue("Enter where the prices come from.")
      document.getElementById(inputId)?.focus()
      return
    }
    if (text === (source ?? "")) {
      onOpenChange(false)
      return
    }
    setSaving(true)
    try {
      await update.mutateAsync({
        assetId,
        referenceId: reference.assetId,
        body: { exchange: text },
      })
    } catch {
      return
    } finally {
      setSaving(false)
    }
    onOpenChange(false)
    sourceSavedToast()
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent>
        <form
          data-slot="source-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!saving) void submit()
          }}
        >
          <Stack gap={4}>
            <DialogTitle>
              {source === null ? "Add source" : "Edit source"}
            </DialogTitle>
            <Field invalid={issue === null ? undefined : true}>
              <FieldLabel>Source of {assetLabel(reference)} prices</FieldLabel>
              <Input
                id={inputId}
                value={draft}
                maxLength={100}
                autoComplete="off"
                onValueChange={(next) => {
                  setDraft(next)
                  setIssue(null)
                }}
              />
              {issue === null ? null : <FieldError match>{issue}</FieldError>}
            </Field>
            <Row justify="end" wrap>
              <DialogClose>Cancel</DialogClose>
              <Button
                type="submit"
                data-variant="solid"
                disabled={saving}
                focusableWhenDisabled
              >
                Save changes
              </Button>
            </Row>
          </Stack>
        </form>
      </DialogContent>
    </Dialog>
  )
}
