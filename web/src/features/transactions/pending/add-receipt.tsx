import { useId, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { Field, FieldLabel } from "@ui-sdk/react/field"

import { EntityPicker, Stack } from "@/components/primitives"
import { useAccounts } from "@/features/accounts/api"
import type { AccountId, UserId } from "@/lib/query"

import type { ReadyReceipt } from "./api"

export function AddReceipt({
  userId,
  receipt,
  isBusy,
  onAdd,
}: {
  userId: UserId
  receipt: ReadyReceipt
  isBusy: boolean
  onAdd: (accountId: AccountId) => void
}) {
  const headingId = useId()
  const accounts = useAccounts(userId)
  const [accountId, setAccountId] = useState<AccountId | null>(
    receipt.accountId
  )
  const options = (accounts.data?.accounts ?? [])
    .filter(
      (account) => !account.hidden || account.accountId === receipt.accountId
    )
    .map((account) => ({
      value: account.accountId,
      label: account.name,
      ...(account.accountTypeName === null
        ? {}
        : { subLabel: account.accountTypeName }),
    }))

  return (
    <section aria-labelledby={headingId}>
      <Stack gap={3} align="start">
        <h3 id={headingId}>New transaction</h3>
        <Field disabled={isBusy}>
          <FieldLabel>Account</FieldLabel>
          <EntityPicker
            value={accountId}
            onValueChange={setAccountId}
            options={options}
            placeholder="Search accounts"
            disabled={isBusy}
          />
        </Field>
        <Button
          disabled={isBusy || accountId === null}
          onClick={() => {
            if (accountId !== null) onAdd(accountId)
          }}
        >
          Add as new transaction
        </Button>
      </Stack>
    </section>
  )
}
