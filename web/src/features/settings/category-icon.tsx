import { createElement } from "react"
import { DynamicIcon, iconNames, type IconName } from "lucide-react/dynamic"

import { curatedIcon } from "./icon-picker-options"

const LUCIDE_NAMES: ReadonlySet<string> = new Set(iconNames)

function isIconName(name: string): name is IconName {
  return LUCIDE_NAMES.has(name)
}

export function CategoryIcon({ name }: { name: string }) {
  const trimmed = name.trim()
  const curated = curatedIcon(trimmed)
  if (curated !== undefined)
    return createElement(curated, { "aria-hidden": true })
  if (!isIconName(trimmed)) return null
  return <DynamicIcon name={trimmed} aria-hidden />
}
