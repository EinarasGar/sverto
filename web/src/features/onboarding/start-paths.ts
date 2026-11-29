export interface StartPath {
  readonly id: "transaction" | "bank"
  readonly title: string
}

export const START_PATHS: readonly StartPath[] = [
  { id: "transaction", title: "Add a transaction" },
  { id: "bank", title: "Connect a bank" },
]
