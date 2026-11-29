import { useEffect, useMemo } from "react"
import { useNavigate, useRouterState } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command"
import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/react/dialog"

import {
  DESTINATIONS,
  destinationFor,
  type NavDestination,
} from "@/components/layout/navigation"

import { usePaletteStore } from "./palette-store"
import type {
  PaletteItem,
  PaletteJump,
  PaletteSection,
} from "./palette-sources"
import {
  matchesQuery,
  useAccountSection,
  useSettingsSection,
} from "./palette-sources"
import { isQuestion } from "./question"

const ASK_MYRA = "ask-myra"
const SEARCH_TRANSACTIONS = "search-transactions"

export function CommandPalette() {
  const open = usePaletteStore((state) => state.open)
  const query = usePaletteStore((state) => state.query)
  const contextDismissed = usePaletteStore((state) => state.contextDismissed)
  const setOpen = usePaletteStore((state) => state.setOpen)
  const setQuery = usePaletteStore((state) => state.setQuery)
  const closePalette = usePaletteStore((state) => state.closePalette)
  const dismissContext = usePaletteStore((state) => state.dismissContext)
  const togglePalette = usePaletteStore((state) => state.togglePalette)

  const navigate = useNavigate()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key.toLowerCase() !== "k") return
      if (!event.metaKey && !event.ctrlKey) return
      event.preventDefault()
      togglePalette()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [togglePalette])

  const jump = useMemo<PaletteJump>(
    () => ({
      toAccount: (accountId) => {
        closePalette()
        void navigate({ to: "/accounts/$accountId", params: { accountId } })
      },
      toSettingsSection: (section) => {
        closePalette()
        void navigate({ to: "/settings", search: { section } })
      },
    }),
    [closePalette, navigate]
  )

  const currentPage = destinationFor(pathname)
  const context = contextDismissed ? undefined : currentPage
  const ask = isQuestion(query)

  const goTo = useMemo<PaletteSection>(
    () => ({
      id: "go-to",
      label: "Go to",
      items: DESTINATIONS.filter((destination) =>
        matchesQuery(query, [destination.label])
      ).map<PaletteItem>((destination: NavDestination) => ({
        id: `go-to:${destination.id}`,
        title: destination.label,
        onSelect: () => {
          closePalette()
          void navigate(destination.link)
        },
      })),
    }),
    [query, closePalette, navigate]
  )

  const accountSection = useAccountSection(query, open, jump)
  const settingsSection = useSettingsSection(query, jump)
  const sections = [goTo, accountSection, settingsSection].filter(
    (section): section is PaletteSection =>
      section !== null && section.items.length > 0
  )

  const typed = query.trim()
  const noMatch = typed.length > 0 && sections.length === 0

  const askQuestion = () => {
    const question = query.trim()
    if (question.length === 0) return
    closePalette()
    void navigate({
      to: "/ai-chat",
      search: {
        ask: question,
        ...(context ? { context: context.label } : {}),
      },
    })
  }

  const run = (value: string) => {
    if (value === ASK_MYRA) {
      askQuestion()
      return
    }
    if (value === SEARCH_TRANSACTIONS) {
      closePalette()
      void navigate({ to: "/transactions", search: { q: typed } })
      return
    }
    for (const section of sections) {
      const item = section.items.find((candidate) => candidate.id === value)
      if (item) {
        item.onSelect()
        return
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogBackdrop />
      <DialogContent aria-label="Search or ask Myra">
        <Command
          filter={false}
          loop
          query={query}
          onQueryChange={(next) => setQuery(next)}
          onAction={run}
        >
          <CommandInput
            aria-label="Search or ask Myra"
            placeholder="Search or ask Myra…"
          />
          {context ? (
            <div data-slot="command-palette-context">
              <span>On {context.label}</span>
              <Button onClick={dismissContext}>Remove context</Button>
            </div>
          ) : null}
          <CommandEmpty>Nothing matches.</CommandEmpty>
          <CommandList>
            {noMatch ? (
              <CommandItem value={SEARCH_TRANSACTIONS}>
                Search transactions for “{typed}”
              </CommandItem>
            ) : null}
            {ask || noMatch ? (
              <CommandItem value={ASK_MYRA}>Ask Myra</CommandItem>
            ) : null}
            {sections.map((section) => (
              <CommandGroup key={section.id}>
                <CommandGroupLabel>{section.label}</CommandGroupLabel>
                {section.items.map((item) => (
                  <CommandItem key={item.id} value={item.id}>
                    {item.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
