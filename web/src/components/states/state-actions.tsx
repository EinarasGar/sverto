import { Button } from "@ui-sdk/react/button"

export type StateAction = {
  label: string
  onClick?: () => void
  kind?: "primary" | "secondary" | "danger"
}

const ACTION_VARIANT = {
  primary: "solid",
  secondary: undefined,
  danger: "destructive",
} as const

export function StateActions({
  actions,
  size,
}: {
  actions: readonly StateAction[]
  size?: "xs"
}) {
  if (actions.length === 0) return null
  return (
    <div data-slot="state-actions">
      {actions.map((action) => (
        <Button
          key={action.label}
          data-variant={ACTION_VARIANT[action.kind ?? "secondary"]}
          data-size={size}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      ))}
    </div>
  )
}
