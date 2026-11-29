import { useEffect, useRef } from "react"

const SENTINEL_ROOT_MARGIN = "600px"

// `enabled` must go false while a page is in flight: a connected observer reports nothing new
// when the sentinel is already on screen, so re-arming after each fetch chains the next page.
export function useLoadMoreSentinel<T extends HTMLElement>({
  enabled,
  onLoadMore,
  rootMargin = SENTINEL_ROOT_MARGIN,
}: {
  enabled: boolean
  onLoadMore: () => void
  rootMargin?: string
}) {
  const sentinel = useRef<T | null>(null)
  const latest = useRef(onLoadMore)

  useEffect(() => {
    latest.current = onLoadMore
  }, [onLoadMore])

  useEffect(() => {
    const node = sentinel.current
    if (node === null || !enabled) return
    if (typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current()
      },
      { rootMargin }
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
    }
  }, [enabled, rootMargin])

  return sentinel
}
