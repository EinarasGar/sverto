import { useVirtualizer } from "@tanstack/react-virtual"
import type { ReactNode } from "react"
import { useRef } from "react"

// A list in a box of its own height that draws only the rows in view.
export function VirtualList<T>({
  items,
  getKey,
  label,
  estimateSize,
  renderItem,
}: {
  items: readonly T[]
  getKey: (item: T) => string
  label: string
  estimateSize: number
  renderItem: (item: T) => ReactNode
}) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // eslint-disable-next-line react-hooks/incompatible-library -- the app is not built with the React Compiler.
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateSize,
    getItemKey: (index) => {
      const item = items[index]
      return item === undefined ? index : getKey(item)
    },
    overscan: 6,
  })

  return (
    <div ref={scrollRef} data-slot="import-virtual-list">
      <ul aria-label={label} style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((row) => {
          const item = items[row.index]
          if (item === undefined) return null
          return (
            <li
              key={row.key}
              ref={virtualizer.measureElement}
              data-index={row.index}
              aria-setsize={items.length}
              aria-posinset={row.index + 1}
              style={{ transform: `translateY(${String(row.start)}px)` }}
            >
              {renderItem(item)}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
