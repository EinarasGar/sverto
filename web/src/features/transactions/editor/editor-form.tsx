import { Button } from "@ui-sdk/react/button"
import { Field, FieldLegend, FieldSet } from "@ui-sdk/react/field"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon, PlusIcon, XIcon } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"

import type { AssetRef } from "@/lib/domain/refs"
import { formatDateStamp } from "@/lib/format"
import { assetQueryOptions } from "@/features/assets/api"
import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type { UserId } from "@/lib/query"
import { Figure } from "@/components/figure"
import { DescriptionList, Row, Stack } from "@/components/primitives"

import { FEE_TYPES, feeTypeLabel } from "../api"
import type { AmountSuggestion } from "./amount-suggestion"
import { withSuggestion } from "./amount-suggestion"
import { AssetSearchField } from "./asset-field"
import { CounterpartyField } from "./counterparty-field"
import {
  ACCOUNT_LABEL,
  ACCOUNT_PLACEHOLDER,
  ADD_FEE,
  AMOUNT_LABEL,
  ASSET_LABEL,
  CATEGORY_LABEL,
  CATEGORY_PLACEHOLDER,
  CURRENCY_LABEL,
  CURRENCY_PLACEHOLDER,
  DATE_LABEL,
  DESCRIPTION_LABEL,
  DESCRIPTION_MAX,
  DESCRIPTION_PLACEHOLDER,
  DIRECTION_LABEL,
  directionLabels,
  FEE_KIND_LABEL,
  feeLegend,
  GIVEN_LEGEND,
  LATEST_PRICE,
  priceOn,
  PAID_BY_LABEL,
  RECEIVED_LEGEND,
  REMOVE_FEE,
  UNITS_LABEL,
} from "./copy"
import { parseEditorDate, dateFieldValue } from "./date-input"
import type { EditorDraft, EditorFeeDraft, EditorFlow } from "./draft"
import { newFeeDraft, setSlot } from "./draft"
import type { FieldOption } from "./fields"
import { DateField, SelectField, TextField } from "./fields"
import type { EditorSlotView, EditorTypeView } from "./layout"
import { impliedRateView } from "./layout"
import { MoneyField } from "./money-field"
import type { EditorReferences } from "./references"
import { assetOption } from "./references"
import { withSuggestedCurrency, writeSlots } from "./form-rules"
import { TypeSelect } from "./type-select"
import type { EditorFieldErrors } from "./validation"

const FEE_KINDS = FEE_TYPES.map((value) => ({
  value,
  label: feeTypeLabel(value),
}))

export interface EditorFormProps {
  userId: UserId
  // A saved transaction keeps its currency when its account changes; a new one takes the
  // new account's.
  isNew: boolean
  view: EditorTypeView
  draft: EditorDraft
  onDraft: (draft: EditorDraft) => void
  // For a change that arrives after a request, when `draft` here may be out of date.
  onDraftUpdate: (update: (draft: EditorDraft) => EditorDraft) => void
  suggestion: AmountSuggestion | null
  onType: (type: TransactionTypeTag) => void
  errors: EditorFieldErrors
  references: EditorReferences
  knownAssets: readonly AssetRef[]
  onAssetResolved: (asset: AssetRef) => void
  lookupAsset: (assetId: number | null) => AssetRef | null
  assetName: (assetId: number | null) => string | null
}

function errorsAt(
  errors: EditorFieldErrors,
  paths: readonly string[]
): readonly string[] {
  const merged: string[] = []
  for (const path of paths) {
    for (const message of errors[path] ?? []) {
      if (!merged.includes(message)) merged.push(message)
    }
  }
  return merged
}

function slotPaths(
  slots: readonly EditorSlotView[],
  property: "account_id" | "asset_id" | "amount"
): string[] {
  return slots.map((slot) => `${slot.shape.field}.${property}`)
}

function withCurrent(
  known: readonly AssetRef[],
  current: AssetRef | null
): readonly AssetRef[] {
  if (current === null) return known
  if (known.some((asset) => asset.assetId === current.assetId)) return known
  return [current, ...known]
}

function withCurrentOption(
  options: readonly FieldOption[],
  current: AssetRef | null
): readonly FieldOption[] {
  if (current === null) return options
  const value = String(current.assetId)
  if (options.some((option) => option.value === value)) return options
  return [assetOption(current), ...options]
}

// A purchase's asset is usually a currency, so those are listed before anything is typed.
function currencyAssets(references: EditorReferences): AssetRef[] {
  return Object.values(references.currencyById).filter(
    (asset) => asset !== undefined
  )
}

function defaultFeeCurrency(
  view: EditorTypeView,
  draft: EditorDraft
): number | null {
  const [primary] = view.slots.filter((slot) => slot.key === "primary")
  const cash =
    primary?.shape.amountKind === "cash"
      ? primary
      : view.slots.find((slot) => slot.shape.amountKind === "cash")
  return cash === undefined ? null : draft.slots[cash.key].assetId
}

function AccountControl({
  props,
  slots,
  label,
}: {
  props: EditorFormProps
  slots: readonly EditorSlotView[]
  label: string
}) {
  const { isNew, view, draft, onDraft, errors, references } = props
  const [first] = slots
  if (first === undefined) return null
  return (
    <SelectField
      label={label}
      placeholder={ACCOUNT_PLACEHOLDER}
      value={draft.slots[first.key].accountId ?? ""}
      options={references.accountOptions(draft.slots[first.key].accountId)}
      errors={errorsAt(errors, slotPaths(slots, "account_id"))}
      onChange={(value) => {
        const accountId = value === "" ? null : value
        onDraft(
          withSuggestedCurrency(
            writeSlots(view, draft, slots, { accountId }),
            view,
            slots,
            accountId,
            references,
            isNew ? draft.slots[first.key].accountId : null
          )
        )
      }}
    />
  )
}

// On a new buy or sell the asset answers the currency question: the cash side takes the
// currency the asset is priced in, unless the person has chosen a currency themselves. A
// currency that only came from the account, or from the asset chosen before, was not chosen.
function useCurrencyOfAsset(
  props: EditorFormProps
): (assetId: number | null, previousAssetId: number | null) => void {
  const { isNew, view, references, onDraftUpdate } = props
  const queryClient = useQueryClient()
  const unitSlots = view.slots.filter(
    (slot) => slot.shape.amountKind === "units"
  )
  const cash = view.slots.find((slot) => slot.shape.amountKind === "cash")
  const [units] = unitSlots

  return (assetId, previousAssetId) => {
    if (!isNew || assetId === null) return
    if (units === undefined || unitSlots.length > 1 || cash === undefined)
      return
    const baseOf = (id: number | null) =>
      id === null
        ? null
        : (queryClient.getQueryData(assetQueryOptions(id).queryKey)?.baseAsset
            ?.assetId ?? null)
    void queryClient
      .fetchQuery({
        ...assetQueryOptions(assetId),
        meta: { suppressGlobalError: true },
      })
      .then((detail) => {
        const currencyId = detail.baseAsset?.assetId
        if (
          currencyId === undefined ||
          references.currencyById[currencyId] === undefined
        ) {
          return
        }
        onDraftUpdate((current) => {
          if (current.slots[units.key].assetId !== assetId) return current
          const held = current.slots[cash.key]
          const unchosen =
            held.assetId === null ||
            held.assetId === references.suggestedCurrency(held.accountId) ||
            held.assetId === baseOf(previousAssetId)
          return unchosen && held.assetId !== currencyId
            ? setSlot(current, cash.key, { assetId: currencyId })
            : current
        })
      })
      .catch(() => undefined)
  }
}

function AssetControl({
  props,
  slots,
}: {
  props: EditorFormProps
  slots: readonly EditorSlotView[]
}) {
  const { view, draft, onDraft, errors, references, knownAssets, lookupAsset } =
    props
  const followAsset = useCurrencyOfAsset(props)
  const [first] = slots
  if (first === undefined) return null
  const assetId = draft.slots[first.key].assetId
  const shown = errorsAt(errors, slotPaths(slots, "asset_id"))
  const apply = (next: number | null) => {
    onDraft(writeSlots(view, draft, slots, { assetId: next }))
    if (first.shape.amountKind === "units") followAsset(next, assetId)
  }

  if (first.currencyOnly) {
    return (
      <SelectField
        label={CURRENCY_LABEL}
        placeholder={CURRENCY_PLACEHOLDER}
        value={assetId === null ? "" : String(assetId)}
        options={withCurrentOption(
          references.currencyOptions,
          lookupAsset(assetId)
        )}
        errors={shown}
        onChange={(value) => {
          apply(value === "" ? null : Number(value))
        }}
      />
    )
  }

  return (
    <AssetSearchField
      label={ASSET_LABEL}
      value={assetId}
      known={withCurrent(
        first.shape.amountKind === "cash"
          ? [...currencyAssets(references), ...knownAssets]
          : knownAssets,
        lookupAsset(assetId)
      )}
      onResolved={props.onAssetResolved}
      errors={shown}
      onChange={apply}
    />
  )
}

// A number and what it counts, side by side, the way the ledger prints them: "500.00 GBP",
// "3.7879 VWRP".
function QuantityRow({
  props,
  slots,
  label,
}: {
  props: EditorFormProps
  slots: readonly EditorSlotView[]
  label: string
}) {
  const { view, draft, onDraft, errors } = props
  const [first] = slots
  if (first === undefined) return null
  return (
    <div data-slot="editor-quantity" data-kind={first.shape.amountKind}>
      <MoneyField
        label={label}
        value={draft.slots[first.key].amountText}
        errors={errorsAt(errors, slotPaths(slots, "amount"))}
        {...(first.shape.sign === "nonZero"
          ? { sign: draft.slots[first.key].flow }
          : {})}
        {...(props.suggestion?.slot === first.key
          ? { placeholder: props.suggestion.amountText }
          : {})}
        onChange={(amountText) => {
          onDraft(writeSlots(view, draft, slots, { amountText }))
        }}
      />
      <AssetControl props={props} slots={slots} />
    </div>
  )
}

function DirectionControl({
  props,
  slot,
}: {
  props: EditorFormProps
  slot: EditorSlotView
}) {
  const { draft, onDraft } = props
  const labels = directionLabels(props.view.type)
  return (
    <Field>
      <SegmentedControl
        aria-label={DIRECTION_LABEL}
        value={draft.slots[slot.key].flow}
        onValueChange={(flow) => {
          if (flow === "out" || flow === "in") {
            onDraft(
              setSlot(draft, slot.key, { flow: flow satisfies EditorFlow })
            )
          }
        }}
      >
        <SegmentedControlIndicator />
        <SegmentedControlItem value="out">{labels.out}</SegmentedControlItem>
        <SegmentedControlItem value="in">{labels.in}</SegmentedControlItem>
      </SegmentedControl>
    </Field>
  )
}

function SideFieldSet({
  props,
  slot,
}: {
  props: EditorFormProps
  slot: EditorSlotView
}) {
  return (
    <FieldSet>
      <FieldLegend>
        {props.view.type === "asset_trade"
          ? slot.isIncoming
            ? RECEIVED_LEGEND
            : GIVEN_LEGEND
          : slot.shape.label}
      </FieldLegend>
      <QuantityRow
        props={props}
        slots={[slot]}
        label={slot.shape.amountKind === "cash" ? AMOUNT_LABEL : UNITS_LABEL}
      />
      <AccountControl props={props} slots={[slot]} label={ACCOUNT_LABEL} />
    </FieldSet>
  )
}

function RateRow({ props }: { props: EditorFormProps }) {
  const { suggestion } = props
  const rate = impliedRateView(
    props.view,
    withSuggestion(props.draft, suggestion),
    props.assetName
  )
  if (rate === null) return null
  const source =
    suggestion === null
      ? null
      : suggestion.pricedOn === null
        ? LATEST_PRICE
        : priceOn(formatDateStamp(suggestion.pricedOn))
  return (
    <DescriptionList
      items={[
        {
          id: "rate",
          term: rate.label,
          details: (
            <Stack gap={0} align="end">
              <Row>
                <Figure value={rate.value} kind="rate" decimals={4} />
                {rate.note === null ? null : <span>{rate.note}</span>}
              </Row>
              {source === null ? null : (
                <span data-slot="cell-note">{source}</span>
              )}
            </Stack>
          ),
        },
      ]}
    />
  )
}

function FeeFields({
  props,
  fee,
  index,
  update,
  remove,
}: {
  props: EditorFormProps
  fee: EditorFeeDraft
  index: number
  update: (patch: Partial<EditorFeeDraft>) => void
  remove: () => void
}) {
  const { isNew, draft, errors, references, lookupAsset } = props
  const path = `fees[${String(index)}]`
  const position = index + 1
  return (
    <FieldSet>
      <FieldLegend>{feeLegend(position, draft.fees.length)}</FieldLegend>
      <div data-slot="editor-fee-kind">
        <Select
          items={FEE_KINDS}
          value={fee.feeType}
          onValueChange={(value) => {
            const kind = FEE_KINDS.find((option) => option.value === value)
            if (kind !== undefined) update({ feeType: kind.value })
          }}
        >
          <SelectTrigger aria-label={FEE_KIND_LABEL}>
            <SelectValue />
            <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
          </SelectTrigger>
          <SelectContent>
            {FEE_KINDS.map((kind) => (
              <SelectItem key={kind.value} value={kind.value}>
                {kind.label}
                <SelectItemIndicator>
                  <CheckIcon className="pointer-events-none" />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button data-variant="ghost" data-size="icon-sm" onClick={remove}>
          <XIcon aria-hidden="true" />
          <span data-slot="visually-hidden">
            {REMOVE_FEE} {position}
          </span>
        </Button>
      </div>
      <div data-slot="editor-quantity" data-kind="cash">
        <MoneyField
          label={AMOUNT_LABEL}
          value={fee.amountText}
          errors={errorsAt(errors, [`${path}.amount`])}
          onChange={(amountText) => {
            update({ amountText })
          }}
        />
        <SelectField
          label={CURRENCY_LABEL}
          placeholder={CURRENCY_PLACEHOLDER}
          value={fee.assetId === null ? "" : String(fee.assetId)}
          options={withCurrentOption(
            references.currencyOptions,
            lookupAsset(fee.assetId)
          )}
          errors={errorsAt(errors, [`${path}.asset_id`])}
          onChange={(value) => {
            update({ assetId: value === "" ? null : Number(value) })
          }}
        />
      </div>
      <SelectField
        label={ACCOUNT_LABEL}
        placeholder={ACCOUNT_PLACEHOLDER}
        value={fee.accountId ?? ""}
        options={references.accountOptions(fee.accountId)}
        errors={errorsAt(errors, [`${path}.account_id`])}
        onChange={(value) => {
          const accountId = value === "" ? null : value
          const suggested = references.suggestedCurrency(accountId)
          const unchosen =
            fee.assetId === null ||
            (isNew &&
              fee.assetId === references.suggestedCurrency(fee.accountId))
          update({
            accountId,
            ...(suggested !== null && unchosen ? { assetId: suggested } : {}),
          })
        }}
      />
    </FieldSet>
  )
}

// A fee is nearly always charged to the account the transaction touches, in its currency,
// so a new one starts with both and asks only for the number.
function startedFee(
  view: EditorTypeView,
  draft: EditorDraft,
  references: EditorReferences
): EditorFeeDraft {
  const [first] = view.slots
  const accountId =
    first === undefined ? null : draft.slots[first.key].accountId
  const fee = newFeeDraft(
    defaultFeeCurrency(view, draft) ?? references.suggestedCurrency(accountId)
  )
  return { ...fee, accountId }
}

function Fees({ props }: { props: EditorFormProps }) {
  const { view, draft, onDraft, references } = props
  const update = (index: number, patch: Partial<EditorFeeDraft>) => {
    onDraft({
      ...draft,
      fees: draft.fees.map((fee, position) =>
        position === index ? { ...fee, ...patch } : fee
      ),
    })
  }

  return (
    <>
      {draft.fees.map((fee, index) => (
        <FeeFields
          key={fee.key}
          props={props}
          fee={fee}
          index={index}
          update={(patch) => {
            update(index, patch)
          }}
          remove={() => {
            onDraft({
              ...draft,
              fees: draft.fees.filter((_, position) => position !== index),
            })
          }}
        />
      ))}
      <Row>
        <Button
          data-size="sm"
          onClick={() => {
            onDraft({
              ...draft,
              fees: [...draft.fees, startedFee(view, draft, references)],
            })
          }}
        >
          <PlusIcon aria-hidden="true" />
          {ADD_FEE}
        </Button>
      </Row>
    </>
  )
}

function DateControl({ props }: { props: EditorFormProps }) {
  const { draft, onDraft, errors } = props
  const shown = errorsAt(errors, ["date"])
  return (
    <DateField
      label={DATE_LABEL}
      value={dateFieldValue(draft.date)}
      {...(shown.length === 0 ? {} : { error: shown.join(" ") })}
      onValueChange={(value) => {
        onDraft({ ...draft, date: parseEditorDate(value, new Date()).date })
      }}
    />
  )
}

// A ledger row, in the order the ledger shows it: the amount, what it was, where.
function SingleFields({
  props,
  slot,
}: {
  props: EditorFormProps
  slot: EditorSlotView
}) {
  const { view, draft, onDraft, errors, references, knownAssets, lookupAsset } =
    props
  return (
    <>
      {view.showsFlowToggle ? (
        <DirectionControl props={props} slot={slot} />
      ) : null}
      <QuantityRow props={props} slots={[slot]} label={slot.shape.label} />
      {view.counterpartySide === null ? null : (
        <CounterpartyField
          userId={props.userId}
          side={view.counterpartySide}
          value={draft.counterparty}
          errors={errorsAt(errors, ["counterparty"])}
          onChange={(counterparty) => {
            onDraft({ ...draft, counterparty })
          }}
        />
      )}
      {view.showsDescription ? (
        <TextField
          label={DESCRIPTION_LABEL}
          placeholder={DESCRIPTION_PLACEHOLDER}
          value={draft.description}
          maxLength={DESCRIPTION_MAX}
          errors={errorsAt(errors, ["description"])}
          onChange={(description) => {
            onDraft({ ...draft, description })
          }}
        />
      ) : null}
      {view.showsCategory ? (
        <SelectField
          label={CATEGORY_LABEL}
          placeholder={CATEGORY_PLACEHOLDER}
          value={draft.categoryId === null ? "" : String(draft.categoryId)}
          options={references.categoryOptions}
          errors={errorsAt(errors, ["category_id"])}
          onChange={(value) => {
            onDraft({
              ...draft,
              categoryId: value === "" ? null : Number(value),
            })
          }}
        />
      ) : null}
      {view.showsOriginAsset ? (
        <AssetSearchField
          label={PAID_BY_LABEL}
          value={draft.originAssetId}
          known={withCurrent(knownAssets, lookupAsset(draft.originAssetId))}
          onResolved={props.onAssetResolved}
          errors={errorsAt(errors, ["origin_asset_id"])}
          onChange={(originAssetId) => {
            onDraft({ ...draft, originAssetId })
          }}
        />
      ) : null}
      <AccountControl props={props} slots={[slot]} label={ACCOUNT_LABEL} />
    </>
  )
}

function DualFields({
  props,
  first,
  second,
}: {
  props: EditorFormProps
  first: EditorSlotView
  second: EditorSlotView
}) {
  const { view } = props
  const both = [first, second]

  if (view.sharedAsset && view.lockedMagnitude) {
    return (
      <>
        <QuantityRow props={props} slots={both} label={AMOUNT_LABEL} />
        <AccountControl
          props={props}
          slots={[first]}
          label={`${first.shape.label} account`}
        />
        <AccountControl
          props={props}
          slots={[second]}
          label={`${second.shape.label} account`}
        />
      </>
    )
  }

  if (view.sharedAccount) {
    const units = both.find((slot) => slot.shape.amountKind === "units")
    const cash = both.find((slot) => slot.shape.amountKind === "cash")
    if (units !== undefined && cash !== undefined) {
      return (
        <>
          <QuantityRow
            props={props}
            slots={[units]}
            label={units.shape.label}
          />
          <QuantityRow props={props} slots={[cash]} label={cash.shape.label} />
          <RateRow props={props} />
          <AccountControl props={props} slots={both} label={ACCOUNT_LABEL} />
        </>
      )
    }
  }

  return (
    <>
      <SideFieldSet props={props} slot={first} />
      <SideFieldSet props={props} slot={second} />
      <RateRow props={props} />
    </>
  )
}

export function EditorForm(props: EditorFormProps) {
  const [first, second] = props.view.slots
  if (first === undefined) return null

  return (
    <div data-slot="field-group">
      <TypeSelect value={props.view.type} onChange={props.onType} />
      {second === undefined ? (
        <SingleFields props={props} slot={first} />
      ) : (
        <DualFields props={props} first={first} second={second} />
      )}
      <DateControl props={props} />
      <Fees props={props} />
    </div>
  )
}
