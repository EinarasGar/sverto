import { useId, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover"
import { CheckIcon, MinusIcon, SlidersHorizontalIcon } from "lucide-react"

import { Figure } from "@/components/figure"
import { AdaptiveSheet } from "@/components/layout/adaptive-sheet"
import { useShellWidth } from "@/components/layout/breakpoints"
import { isJointAccount } from "@/lib/domain/accounts"

import { FILTER_GROUP_LABELS, type FilterGroup } from "./portfolio-filter"

const TITLE = "Show in portfolio"

interface FilterProps {
  groups: readonly FilterGroup[]
  hidden: readonly string[]
  onHiddenChange: (hidden: string[]) => void
}

function FilterGroups({ groups, hidden, onHiddenChange }: FilterProps) {
  const id = useId()
  return (
    <div data-slot="portfolio-filter-groups">
      {groups.map((group) => {
        const groupIds = group.rows.map((row) => row.accountId)
        const labelId = `${id}-${group.kind}`
        return (
          <CheckboxGroup
            key={group.kind}
            aria-labelledby={labelId}
            allValues={groupIds}
            value={group.rows
              .filter((row) => !row.hidden)
              .map((row) => row.accountId)}
            onValueChange={(shown) => {
              onHiddenChange([
                ...hidden.filter((accountId) => !groupIds.includes(accountId)),
                ...groupIds.filter((accountId) => !shown.includes(accountId)),
              ])
            }}
          >
            <label data-slot="item" data-size="xs">
              <Checkbox parent>
                <CheckboxIndicator>
                  {(state) =>
                    state.indeterminate ? <MinusIcon /> : <CheckIcon />
                  }
                </CheckboxIndicator>
              </Checkbox>
              <span id={labelId} data-slot="portfolio-filter-group-label">
                {FILTER_GROUP_LABELS[group.kind]}
              </span>
            </label>
            {group.rows.map((row) => (
              <label key={row.accountId} data-slot="item" data-size="xs">
                <Checkbox value={row.accountId}>
                  <CheckboxIndicator>
                    <CheckIcon />
                  </CheckboxIndicator>
                </Checkbox>
                <div data-slot="item-content">
                  <span data-slot="item-title">{row.name}</span>
                  {row.ownershipShare !== null &&
                  isJointAccount(row.ownershipShare) ? (
                    <span data-slot="item-description">
                      <Figure
                        value={row.ownershipShare}
                        kind="percent"
                        scale="ratio"
                        decimals={0}
                      />{" "}
                      yours
                    </span>
                  ) : null}
                </div>
                <div data-slot="item-actions">
                  <Figure value={row.value} emptyLabel="No exchange rate" />
                </div>
              </label>
            ))}
          </CheckboxGroup>
        )
      })}
    </div>
  )
}

function ResetButton({
  hidden,
  onHiddenChange,
}: Pick<FilterProps, "hidden" | "onHiddenChange">) {
  return (
    <Button
      data-variant="ghost"
      data-size="sm"
      disabled={hidden.length === 0}
      onClick={() => {
        onHiddenChange([])
      }}
    >
      Reset
    </Button>
  )
}

// A popover beside the button where there is room; the bottom sheet on a phone.
export function PortfolioFilterButton(props: FilterProps) {
  const phone = useShellWidth() === "phone"
  const [open, setOpen] = useState(false)
  const count = props.groups.reduce(
    (total, group) => total + group.rows.filter((row) => row.hidden).length,
    0
  )
  const label = (
    <>
      <SlidersHorizontalIcon aria-hidden="true" />
      <span data-slot="portfolio-filter-label">Filter</span>
      {count === 0 ? null : (
        <span data-slot="badge" data-variant="secondary">
          {count}
          <span data-slot="visually-hidden"> hidden</span>
        </span>
      )}
    </>
  )

  if (phone) {
    return (
      <>
        <Button
          aria-haspopup="dialog"
          disabled={props.groups.length === 0}
          onClick={() => {
            setOpen(true)
          }}
        >
          {label}
        </Button>
        <AdaptiveSheet
          open={open}
          onOpenChange={setOpen}
          title={TITLE}
          headerActions={<ResetButton {...props} />}
        >
          <FilterGroups {...props} />
        </AdaptiveSheet>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button disabled={props.groups.length === 0} />}>
        {label}
      </PopoverTrigger>
      <PopoverContent data-kind="portfolio-filter" align="end" sideOffset={4}>
        <div data-slot="portfolio-filter-header">
          <PopoverTitle>{TITLE}</PopoverTitle>
          <ResetButton {...props} />
        </div>
        <FilterGroups {...props} />
      </PopoverContent>
    </Popover>
  )
}
