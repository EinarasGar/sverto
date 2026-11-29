import { startTransition, useMemo, useState } from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon, EllipsisIcon } from "lucide-react"

import { useUserId } from "@/auth"
import {
  HeroChart,
  type ChartPeriod,
  type ChartPoint,
} from "@/components/chart"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { Row, Section, Stack } from "@/components/primitives"
import { EmptyState, LoadingState } from "@/components/states"
import type { AssetRef } from "@/lib/domain/refs"
import { assetDisplayName, assetLabel } from "@/lib/domain/refs"

import type { AssetDetail, Valuation } from "./api"
import {
  userAssetPairQueryOptions,
  userAssetPairRatesQueryOptions,
  userAssetQueryOptions,
} from "./api"
import { AddPairDialog, DeletePairDialog, SourceDialog } from "./pair-dialogs"
import { toValuations } from "./valuation"
import { ValuationDialog } from "./valuation-dialog"
import { ValuationLog } from "./valuation-log"

// A custom asset is valued once or twice a year, so the shared 1-month default shows nothing.
const VALUATION_PERIOD: ChartPeriod = "all"

// The card sits above the asset's transactions, so it shows the latest few and folds the rest.
const ROWS_DRAWN = 8

type OpenDialog =
  | { kind: "valuation"; valuation: Valuation | null }
  | { kind: "pair" }
  | { kind: "source"; source: string | null }

function PricedIn({
  pairs,
  reference,
  onSelect,
}: {
  pairs: readonly AssetRef[]
  reference: AssetRef
  onSelect: (assetId: number) => void
}) {
  const items = useMemo(
    () =>
      pairs.map((pair) => ({
        value: String(pair.assetId),
        label: assetLabel(pair),
      })),
    [pairs]
  )
  return (
    <Select
      items={items}
      value={String(reference.assetId)}
      onValueChange={(next) => {
        if (typeof next === "string") onSelect(Number(next))
      }}
    >
      <SelectTrigger aria-label="Priced in">
        <SelectValue />
        <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
      </SelectTrigger>
      <SelectContent>
        {pairs.map((pair) => {
          const label = assetLabel(pair)
          const name = assetDisplayName(pair)
          return (
            <SelectItem key={pair.assetId} value={String(pair.assetId)}>
              <span>{label}</span>
              {name === label ? null : <span>{name}</span>}
              <SelectItemIndicator>
                <CheckIcon className="pointer-events-none" />
              </SelectItemIndicator>
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}

function PricedSection({
  detail,
  reference,
  withChart,
  onSelect,
  onOpen,
  onRemove,
}: {
  detail: AssetDetail
  reference: AssetRef
  withChart: boolean
  onSelect: (assetId: number) => void
  onOpen: (dialog: OpenDialog) => void
  onRemove: () => void
}) {
  const userId = useUserId()
  const [period, setPeriod] = useState<ChartPeriod>(VALUATION_PERIOD)
  const currency = assetLabel(reference)
  const pair = useSuspenseQuery(
    userAssetPairQueryOptions(userId, detail.assetId, reference.assetId)
  ).data
  const rates = useSuspenseQuery(
    userAssetPairRatesQueryOptions(
      userId,
      detail.assetId,
      reference.assetId,
      VALUATION_PERIOD
    )
  ).data
  // The chart's period narrows the chart only: the list below is the whole record.
  const charted = useSuspenseQuery(
    userAssetPairRatesQueryOptions(
      userId,
      detail.assetId,
      reference.assetId,
      withChart ? period : VALUATION_PERIOD
    )
  ).data

  const valuations = useMemo(() => toValuations(rates), [rates])
  const points = useMemo<ChartPoint[]>(
    () => charted.map((point) => ({ date: point.date, value: point.rate })),
    [charted]
  )
  const hasChart = withChart && pair.quote !== null
  const addValuation = () => {
    onOpen({ kind: "valuation", valuation: null })
  }

  const section = (
    <Section
      title="Valuations"
      description={pair.exchange === null ? null : `Source: ${pair.exchange}`}
      actions={
        <Row>
          {detail.pairs.length > 1 ? (
            <PricedIn
              pairs={detail.pairs}
              reference={reference}
              onSelect={onSelect}
            />
          ) : null}
          <Menu>
            <MenuTrigger aria-label="Pricing">
              <EllipsisIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuContent className="min-w-44" align="end" sideOffset={4}>
              <MenuItem
                onSelect={() => {
                  onOpen({ kind: "pair" })
                }}
              >
                Add pricing asset
              </MenuItem>
              <MenuItem
                onSelect={() => {
                  onOpen({ kind: "source", source: pair.exchange })
                }}
              >
                {pair.exchange === null ? "Add source" : "Edit source"}
              </MenuItem>
              <MenuSeparator />
              <MenuItem data-variant="destructive" onSelect={onRemove}>
                Remove {currency} pricing
              </MenuItem>
            </MenuContent>
          </Menu>
          <Button data-variant="solid" onClick={addValuation}>
            Add valuation
          </Button>
        </Row>
      }
    >
      {valuations.length === 0 ? (
        <EmptyState headline="No valuations yet" headingLevel="none" />
      ) : (
        <ValuationLog
          valuations={valuations}
          currency={currency}
          valueHeader="Price"
          initialRows={ROWS_DRAWN}
          onOpen={(valuation) => {
            onOpen({ kind: "valuation", valuation })
          }}
        />
      )}
    </Section>
  )

  if (!hasChart) return section
  return (
    <Stack gap={6}>
      <HeroChart
        data={points}
        currency={currency}
        label={`${detail.ticker} in ${currency}`}
        size="tall"
        period={period}
        onPeriodChange={(next) => {
          startTransition(() => {
            setPeriod(next)
          })
        }}
        emptyLabel={
          points.length === 1
            ? "Add a second valuation to draw a chart"
            : "No history in this period"
        }
      />
      {section}
    </Stack>
  )
}

function CustomAssetSection({
  assetId,
  withChart,
}: {
  assetId: number
  withChart: boolean
}) {
  const userId = useUserId()
  const detail = useSuspenseQuery(userAssetQueryOptions(userId, assetId)).data
  const [chosen, setChosen] = useState<number | null>(null)
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  // Kept after the dialog closes, so its title does not go blank while it animates out.
  const [removal, setRemoval] = useState<{
    reference: AssetRef
    open: boolean
  } | null>(null)

  // The base asset outlives its pair, so it is the fallback only while it is still a pair.
  const reference =
    detail.pairs.find((pair) => pair.assetId === chosen) ??
    detail.pairs.find((pair) => pair.assetId === detail.baseAsset?.assetId) ??
    detail.pairs[0] ??
    null

  const choose = (next: number | null) => {
    startTransition(() => {
      setChosen(next)
    })
  }
  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null)
  }

  return (
    <div data-slot="custom-asset-valuations">
      {reference === null ? (
        <Section title="Valuations">
          <EmptyState
            headline="No pricing asset yet"
            headingLevel="none"
            actions={[
              {
                label: "Add pricing asset",
                kind: "primary",
                onClick: () => {
                  setDialog({ kind: "pair" })
                },
              },
            ]}
          />
        </Section>
      ) : (
        <PricedSection
          key={reference.assetId}
          detail={detail}
          reference={reference}
          withChart={withChart}
          onSelect={choose}
          onOpen={setDialog}
          onRemove={() => {
            setRemoval({ reference, open: true })
          }}
        />
      )}

      {dialog?.kind === "valuation" && reference !== null ? (
        <ValuationDialog
          assetId={assetId}
          referenceId={reference.assetId}
          currency={assetLabel(reference)}
          noun="Price"
          valuation={dialog.valuation}
          onOpenChange={closeDialog}
        />
      ) : null}

      {dialog?.kind === "pair" ? (
        <AddPairDialog
          assetId={assetId}
          ticker={detail.ticker}
          existing={detail.pairs}
          onOpenChange={closeDialog}
          onAdded={choose}
        />
      ) : null}

      {dialog?.kind === "source" && reference !== null ? (
        <SourceDialog
          assetId={assetId}
          reference={reference}
          source={dialog.source}
          onOpenChange={closeDialog}
        />
      ) : null}

      <DeletePairDialog
        assetId={assetId}
        ticker={detail.ticker}
        reference={removal?.reference ?? null}
        open={removal?.open ?? false}
        onOpenChange={(open) => {
          if (!open) setRemoval((current) => current && { ...current, open })
        }}
        onDeleted={() => {
          choose(null)
        }}
      />
    </div>
  )
}

export function CustomAssetPanel({
  assetId,
  withChart,
}: {
  assetId: number
  withChart: boolean
}) {
  return (
    <PanelBoundary
      pending={
        <Section title="Valuations">
          <LoadingState label="Loading valuations" />
        </Section>
      }
    >
      <CustomAssetSection assetId={assetId} withChart={withChart} />
    </PanelBoundary>
  )
}
