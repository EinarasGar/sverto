import { useId, useMemo, useState, type KeyboardEvent } from "react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command"
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover"
import { ChevronDownIcon } from "lucide-react"

import { CategoryIcon } from "./category-icon"
import { ICON_GROUPS, searchIcons } from "./icon-picker-options"

const ITEM = '[data-slot="command-item"]'

function IconItem({ name, chosen }: { name: string; chosen: boolean }) {
  return (
    <CommandItem
      value={name}
      label={name}
      aria-label={chosen ? `${name}, current` : name}
      title={name}
      data-icon={name}
      {...(chosen ? { "data-current": "" } : {})}
    >
      <CategoryIcon name={name} />
    </CommandItem>
  )
}

// The list is laid out as a grid, so Up and Down go to the icon above or below instead of
// the previous or next one, wherever the rows happen to wrap.
function iconInDirection(
  list: HTMLElement,
  key: "ArrowUp" | "ArrowDown"
): string | null {
  const items = [...list.querySelectorAll<HTMLElement>(ITEM)]
  const current = items.find((item) => item.hasAttribute("data-highlighted"))
  if (current === undefined) return items[0]?.dataset.icon ?? null
  const from = current.getBoundingClientRect()
  const ahead = items
    .map((item) => {
      const box = item.getBoundingClientRect()
      return {
        icon: item.dataset.icon ?? null,
        rows: key === "ArrowDown" ? box.top - from.top : from.top - box.top,
        across: Math.abs(box.left - from.left),
      }
    })
    .filter((item) => item.rows >= 1)
  const nearest = Math.min(...ahead.map((item) => item.rows))
  const inRow = ahead
    .filter((item) => item.rows - nearest < 1)
    .sort((a, b) => a.across - b.across)
  return inRow[0]?.icon ?? current.dataset.icon ?? null
}

function iconBeside(list: HTMLElement, step: 1 | -1): string | null {
  const items = [...list.querySelectorAll<HTMLElement>(ITEM)]
  const index = items.findIndex((item) => item.hasAttribute("data-highlighted"))
  return items[index + step]?.dataset.icon ?? null
}

export function IconPicker({
  value,
  onValueChange,
  labelledBy,
  invalid = false,
  disabled = false,
}: {
  value: string
  onValueChange: (value: string) => void
  labelledBy: string
  invalid?: boolean
  disabled?: boolean
}) {
  const valueId = useId()
  const [open, setOpen] = useState(false)
  const [list, setList] = useState<HTMLDivElement | null>(null)
  const [query, setQuery] = useState("")
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const searching = query.trim() !== ""
  const results = useMemo(() => searchIcons(query), [query])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (list === null) return
    const input = event.currentTarget
    let next: string | null
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      next = iconInDirection(list, event.key)
    } else if (
      event.key === "ArrowRight" &&
      input.selectionStart === input.value.length
    ) {
      next = iconBeside(list, 1)
    } else if (event.key === "ArrowLeft" && input.selectionEnd === 0) {
      next = iconBeside(list, -1)
    } else {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    if (next !== null) setHighlighted(next)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) return
        setQuery("")
        setHighlighted(value === "" ? null : value)
      }}
    >
      <PopoverTrigger
        data-kind="icon-picker"
        disabled={disabled}
        aria-labelledby={`${labelledBy} ${valueId}`}
        {...(invalid ? { "aria-invalid": true } : {})}
      >
        <span data-slot="icon-picker-value">
          <CategoryIcon name={value} />
          <span id={valueId}>{value === "" ? "Choose an icon" : value}</span>
        </span>
        <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent data-kind="icon-picker" aria-label="Choose an icon">
        <Command
          filter={false}
          loop={false}
          query={query}
          onQueryChange={(next) => {
            setQuery(next)
          }}
          value={highlighted}
          onValueChange={(next) => {
            setHighlighted(next)
          }}
          onAction={(name) => {
            onValueChange(name)
            setOpen(false)
          }}
        >
          <CommandInput
            aria-label="Search icons"
            placeholder="Search icons"
            onKeyDownCapture={onKeyDown}
          />
          <CommandEmpty>No icons match.</CommandEmpty>
          <CommandList ref={setList}>
            {searching
              ? results.map((option) => (
                  <IconItem
                    key={option.name}
                    name={option.name}
                    chosen={option.name === value}
                  />
                ))
              : ICON_GROUPS.map((group) => (
                  <CommandGroup key={group.label}>
                    <CommandGroupLabel>{group.label}</CommandGroupLabel>
                    {group.icons.map((option) => (
                      <IconItem
                        key={option.name}
                        name={option.name}
                        chosen={option.name === value}
                      />
                    ))}
                  </CommandGroup>
                ))}
          </CommandList>
        </Command>
        {searching ? null : (
          <p data-slot="icon-picker-hint">Search to find more icons.</p>
        )}
      </PopoverContent>
    </Popover>
  )
}
