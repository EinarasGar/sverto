import type { KeyboardEvent, MouseEvent } from "react"

const NESTED_CONTROL = "button,input,label,a,[role='checkbox']"

export function fromNestedControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(NESTED_CONTROL) !== null
}

export function rowActivation<T extends HTMLElement>(activate: () => void) {
  return {
    tabIndex: 0,
    onClick: (event: MouseEvent<T>) => {
      if (fromNestedControl(event.target)) return
      activate()
    },
    onKeyDown: (event: KeyboardEvent<T>) => {
      if (event.key !== "Enter" && event.key !== " ") return
      if (fromNestedControl(event.target)) return
      event.preventDefault()
      activate()
    },
  }
}
