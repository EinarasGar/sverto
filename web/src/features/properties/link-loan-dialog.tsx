import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field"

import { useUserId } from "@/auth"
import type { PickerOption } from "@/components/primitives"
import { EntityPicker, Row, Stack } from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { useAccountsSuspense } from "@/features/accounts/api"
import { firstInvalidControl } from "@/features/transactions/editor/focus"
import { normalizeError } from "@/lib/errors"

import type { Property } from "./api"
import { useLinkPropertyLoan, usePropertiesSuspense } from "./api"
import { linkableLoans } from "./loans"

export function LinkLoanDialog({
  property,
  onOpenChange,
}: {
  property: Property
  onOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const accounts = useAccountsSuspense(userId)
  const properties = usePropertiesSuspense(userId)
  const link = useLinkPropertyLoan(userId, { suppressGlobalError: true })
  const [selected, setSelected] = useState<string | null>(null)
  const [issue, setIssue] = useState<string | null>(null)
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (issue !== null) firstInvalidControl(body.current)?.focus()
  }, [issue])

  const options = useMemo(
    (): PickerOption[] =>
      linkableLoans(accounts, properties).map((account) => ({
        value: account.accountId,
        label: account.name,
        ...(account.accountTypeName === null
          ? {}
          : { subLabel: account.accountTypeName }),
      })),
    [accounts, properties]
  )

  async function submit() {
    if (selected === null) {
      setIssue("Choose a loan.")
      return
    }
    const name = accounts.byId[selected]?.name ?? "The loan"
    try {
      await link.mutateAsync({
        propertyId: property.propertyId,
        accountId: selected,
      })
      onOpenChange(false)
      toast.add({
        type: "success",
        title: `${name} linked to ${property.name}`,
      })
    } catch (error) {
      const normalized = normalizeError(error)
      setIssue(
        normalized.kind === "conflict"
          ? "That loan is already linked to another property."
          : normalized.message
      )
    }
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogBackdrop />
      <DialogContent>
        <Stack gap={4} ref={body}>
          <DialogTitle>Link loan</DialogTitle>
          <Field invalid={issue === null ? undefined : true}>
            <FieldLabel>Loan</FieldLabel>
            <EntityPicker
              value={selected}
              placeholder="Search loans"
              emptyLabel="No unlinked mortgage or loan accounts."
              invalid={issue !== null}
              options={options}
              onValueChange={(next) => {
                setIssue(null)
                setSelected(next)
              }}
            />
            {issue === null ? null : <FieldError match>{issue}</FieldError>}
          </Field>
          <Row justify="end">
            <DialogClose>Cancel</DialogClose>
            <Button data-variant="solid" onClick={submit}>
              Link loan
            </Button>
          </Row>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}
