import { Button } from "@ui-sdk/react/button"
import { useShortcutHint } from "@ui-sdk/react/shortcuts"
import { SearchIcon } from "lucide-react"

import { usePaletteStore } from "@/components/command-palette/palette-store"

export function SidebarSearch() {
  const openPalette = usePaletteStore((state) => state.openPalette)
  const hint = useShortcutHint("mod+k")
  const keys = hint.text.includes("⌘") ? ["⌘", "K"] : ["Ctrl", "K"]

  return (
    <button
      type="button"
      data-slot="sidebar-search"
      aria-keyshortcuts={hint.ariaKeyshortcuts}
      onClick={() => openPalette()}
    >
      <SearchIcon />
      <span>Search…</span>
      <kbd data-slot="kbd-group" aria-hidden="true">
        {keys.map((key) => (
          <kbd key={key}>{key}</kbd>
        ))}
      </kbd>
    </button>
  )
}

export function SearchButton() {
  const openPalette = usePaletteStore((state) => state.openPalette)

  return <Button onClick={() => openPalette()}>Search</Button>
}
