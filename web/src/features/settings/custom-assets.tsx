import { useRef, useState, type MouseEvent } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { useBaseCurrency, useUserId } from "@/auth"
import { formatDateStamp, formatTimeAgo } from "@/lib/format"
import { assetLabel, isCurrencyAssetType } from "@/lib/domain/refs"
import { Figure } from "@/components/figure"
import {
  ConfirmDialog,
  DataTable,
  Row,
  Stack,
  toast,
} from "@/components/primitives"
import { EmptyState, ErrorState, LoadingState } from "@/components/states"
import type { AssetTypeRef, CustomAssetValuation } from "@/features/assets/api"
import {
  assetTypesQueryOptions,
  customAssetFormSchema,
  useCreateCustomAsset,
  useCustomAssetValuations,
  useDeleteCustomAsset,
} from "@/features/assets/api"
import { useRequiredBaseAssetId } from "@/features/portfolio/api"

import {
  focusFirstInvalid,
  serverIssues,
  zodIssues,
  type FieldIssues,
} from "./form-issues"
import { IssueText } from "./issue-text"
import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"
import { useDialogTarget } from "./use-dialog-target"

const ADD_CUSTOM_ASSET = "Add custom asset"

function CustomAssetForm({
  assetTypes,
  baseAssetId,
  pending,
  onSave,
}: {
  assetTypes: readonly AssetTypeRef[]
  baseAssetId: number
  pending: boolean
  onSave: (body: {
    ticker: string
    name: string
    asset_type: number
    base_asset_id: number
  }) => Promise<unknown>
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [ticker, setTicker] = useState("")
  const [name, setName] = useState("")
  const [assetType, setAssetType] = useState<string | null>(
    assetTypes[0] === undefined ? null : String(assetTypes[0].id)
  )
  const [issues, setIssues] = useState<FieldIssues>({})

  const submit = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const parsed = customAssetFormSchema.safeParse({
      ticker,
      name,
      asset_type: Number(assetType),
      base_asset_id: baseAssetId,
    })
    if (!parsed.success) {
      setIssues(zodIssues(parsed.error))
      focusFirstInvalid(formRef.current)
      return undefined
    }
    setIssues({})
    return onSave(parsed.data).catch((error: unknown) => {
      setIssues(serverIssues(error))
      focusFirstInvalid(formRef.current)
    })
  }

  return (
    <Stack
      render={
        <form
          ref={formRef}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
          }}
        />
      }
    >
      <Field invalid={issues.ticker !== undefined} disabled={pending}>
        <FieldLabel>Ticker</FieldLabel>
        <Input value={ticker} onValueChange={setTicker} />
        <IssueText message={issues.ticker} />
      </Field>
      <Field invalid={issues.name !== undefined} disabled={pending}>
        <FieldLabel>Name</FieldLabel>
        <Input value={name} onValueChange={setName} />
        <IssueText message={issues.name} />
      </Field>
      <Field invalid={issues.asset_type !== undefined} disabled={pending}>
        <FieldLabel>Asset type</FieldLabel>
        <Select<string>
          value={assetType}
          onValueChange={(next) => {
            setAssetType(next)
          }}
          items={assetTypes.map((type) => ({
            value: String(type.id),
            label: type.name,
          }))}
          placeholder="Choose an asset type"
        >
          <SelectTrigger>
            <SelectValue />
            <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
          </SelectTrigger>
          <SelectContent>
            {assetTypes.map((type) => (
              <SelectItem key={type.id} value={String(type.id)}>
                {type.name}
                <SelectItemIndicator>
                  <CheckIcon className="pointer-events-none" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <IssueText message={issues.asset_type} />
      </Field>
      <Row justify="end" wrap>
        <DialogClose disabled={pending}>Cancel</DialogClose>
        <Button type="submit" data-variant="solid" onClick={submit}>
          {ADD_CUSTOM_ASSET}
        </Button>
      </Row>
    </Stack>
  )
}

function NewCustomAssetDialog({
  open,
  onOpenChange,
  baseAssetId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  baseAssetId: number
}) {
  const userId = useUserId()
  const create = useCreateCustomAsset(userId)
  const assetTypes = useQuery(assetTypesQueryOptions())

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      dismissible={!create.isPending}
    >
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>{ADD_CUSTOM_ASSET}</DialogTitle>
        {assetTypes.isPending ? (
          <LoadingState label="Loading asset types" />
        ) : assetTypes.isError ? (
          <ErrorState
            headline="Asset types could not be loaded"
            headingLevel="none"
            actions={[
              {
                label: "Try again",
                onClick: () => {
                  void assetTypes.refetch()
                },
              },
            ]}
          />
        ) : (
          <CustomAssetForm
            assetTypes={assetTypes.data.filter(
              (type) => !isCurrencyAssetType(type.id)
            )}
            baseAssetId={baseAssetId}
            pending={create.isPending}
            onSave={async (body) => {
              await create.mutateAsync({ body })
              onOpenChange(false)
              toast.add({ type: "success", title: `${body.ticker} added` })
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function valuedOnLabel(valuation: CustomAssetValuation, now: Date): string {
  if (valuation.quote === null) return ""
  const { asOf } = valuation.quote
  return `${formatDateStamp(asOf, { year: "always", now })}, ${formatTimeAgo(asOf, now)}`
}

function CustomAssetsTable({
  baseAssetId,
  onCreate,
}: {
  baseAssetId: number
  onCreate: () => void
}) {
  const userId = useUserId()
  const baseCurrency = useBaseCurrency()
  const valuations = useCustomAssetValuations(userId, baseAssetId)
  const remove = useDeleteCustomAsset(userId)
  const pending = useDialogTarget<CustomAssetValuation>()
  const now = new Date()

  if (valuations.length === 0) {
    return (
      <EmptyState
        headline="No custom assets yet"
        headingLevel="none"
        actions={[
          { label: ADD_CUSTOM_ASSET, kind: "primary", onClick: onCreate },
        ]}
      />
    )
  }

  return (
    <>
      <DataTable<CustomAssetValuation>
        caption="Custom assets"
        rows={valuations}
        rowKey={(valuation) => String(valuation.asset.assetId)}
        columns={[
          {
            id: "asset",
            header: "Asset",
            rowHeader: true,
            cell: (valuation) => (
              <Link
                to="/portfolio/$assetId"
                params={{ assetId: String(valuation.asset.assetId) }}
              >
                {assetLabel(valuation.asset)}
              </Link>
            ),
          },
          {
            id: "price",
            header: `Price (${baseCurrency})`,
            numeric: true,
            cell: (valuation) => {
              if (valuation.status === "loading") return null
              if (valuation.quote === null) return "No price"
              return <Figure value={valuation.quote.rate} kind="rate" />
            },
          },
          {
            id: "valued",
            header: "Valued on",
            showFrom: "stacked",
            cell: (valuation) => valuedOnLabel(valuation, now),
          },
          {
            id: "actions",
            header: <span data-slot="visually-hidden">Actions</span>,
            cell: (valuation) => (
              <Button
                data-variant="ghost"
                data-size="icon-sm"
                aria-label={`Delete ${assetLabel(valuation.asset)}`}
                onClick={() => {
                  pending.show(valuation)
                }}
              >
                <Trash2Icon aria-hidden />
              </Button>
            ),
          },
        ]}
      />
      <ConfirmDialog
        open={pending.open}
        onOpenChange={pending.setOpen}
        title={`Delete ${pending.target === null ? "" : assetLabel(pending.target.asset)}?`}
        description="Its valuations are deleted too. This cannot be undone."
        confirmLabel="Delete asset"
        onConfirm={() => {
          const target = pending.target
          if (target === null) return undefined
          return remove
            .mutateAsync({ assetId: target.asset.assetId })
            .then(() => {
              toast.add({
                type: "success",
                title: `${assetLabel(target.asset)} deleted`,
              })
            })
            .catch(() => undefined)
        }}
      />
    </>
  )
}

export function CustomAssetsBlock() {
  const baseAssetId = useRequiredBaseAssetId()
  const creating = useDialogTarget<true>()
  const startCreate = () => {
    creating.show(true)
  }

  return (
    <SettingsGroup
      title="Custom assets"
      note="Priced by you, not by market data"
      action={
        <Button data-size="sm" onClick={startCreate}>
          <PlusIcon aria-hidden />
          New asset
        </Button>
      }
    >
      <SettingsBoundary
        loading="Loading custom assets"
        failed="Your custom assets could not be loaded"
      >
        <CustomAssetsTable baseAssetId={baseAssetId} onCreate={startCreate} />
      </SettingsBoundary>
      {creating.target === null ? null : (
        <NewCustomAssetDialog
          key={creating.version}
          open={creating.open}
          onOpenChange={creating.setOpen}
          baseAssetId={baseAssetId}
        />
      )}
    </SettingsGroup>
  )
}
