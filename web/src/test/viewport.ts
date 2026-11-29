import { act } from "@testing-library/react"

type Listener = () => void

export function stubViewport(initialWidth: number) {
  let width = initialWidth
  const listeners = new Set<Listener>()

  window.matchMedia = ((query: string) => {
    const minWidth = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0)
    const list = {
      get matches() {
        return width >= minWidth
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, listener: Listener) =>
        listeners.add(listener),
      removeEventListener: (_: string, listener: Listener) =>
        listeners.delete(listener),
      dispatchEvent: () => false,
    }
    return list as unknown as MediaQueryList
  }) as typeof window.matchMedia

  return (next: number) => {
    width = next
    act(() => {
      for (const listener of [...listeners]) listener()
    })
  }
}
