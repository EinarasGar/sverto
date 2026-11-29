import { useNavigate } from "@tanstack/react-router"

import { EmptyState, LoadingState } from "@/components/states"

import { NEW_TRANSACTION } from "../editor"

export function LedgerLoading() {
  return <LoadingState label="Loading transactions" />
}

export function LedgerEmpty({ onAdd }: { onAdd: () => void }) {
  const navigate = useNavigate()
  return (
    <EmptyState
      headline="No transactions yet"
      actions={[
        { label: NEW_TRANSACTION, kind: "primary", onClick: onAdd },
        {
          label: "Connect a bank",
          onClick: () => {
            void navigate({
              to: "/settings",
              search: { section: "connections" },
            })
          },
        },
      ]}
    />
  )
}

export function LedgerSearchEmpty({
  query,
  onClear,
}: {
  query: string
  onClear: () => void
}) {
  return (
    <EmptyState
      headline={`No transactions match “${query}”.`}
      actions={[{ label: "Clear search", kind: "primary", onClick: onClear }]}
    />
  )
}

export function LedgerFilteredEmpty({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      headline="No transactions match."
      actions={[{ label: "Clear filter", kind: "primary", onClick: onClear }]}
    />
  )
}
