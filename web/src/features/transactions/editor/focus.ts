// A Select keeps a hidden textarea for form posts that hands any focus to its trigger; it
// is not a control someone types in.
const CONTROL_SELECTOR =
  'input:not([type="hidden"]):not([aria-hidden="true"]):not(:disabled), select:not(:disabled), textarea:not([data-slot="select-form-input"]):not(:disabled)'

export function firstControl(root: HTMLElement | null): HTMLElement | null {
  return root?.querySelector<HTMLElement>(CONTROL_SELECTOR) ?? null
}

export function firstInvalidControl(
  root: HTMLElement | null
): HTMLElement | null {
  return root?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? null
}
