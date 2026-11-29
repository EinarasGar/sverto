import { useCallback, useState } from "react"

export interface DialogTarget<T> {
  readonly target: T | null
  readonly open: boolean
  readonly version: number
  readonly show: (target: T) => void
  readonly setOpen: (open: boolean) => void
}

// The target outlives the close so the dialog keeps its title while it animates out;
// `version` changes on every open so a keyed form starts fresh.
export function useDialogTarget<T>(): DialogTarget<T> {
  const [state, setState] = useState<{
    target: T | null
    open: boolean
    version: number
  }>({ target: null, open: false, version: 0 })

  const show = useCallback((target: T) => {
    setState((previous) => ({
      target,
      open: true,
      version: previous.version + 1,
    }))
  }, [])

  const setOpen = useCallback((open: boolean) => {
    setState((previous) => ({ ...previous, open }))
  }, [])

  return { ...state, show, setOpen }
}
