import type { ReactNode } from "react"

export function AuthShell({ children }: { children: ReactNode }) {
  return <main data-slot="auth-shell">{children}</main>
}
