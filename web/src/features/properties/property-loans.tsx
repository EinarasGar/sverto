import { useRef } from "react"
import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { Figure } from "@/components/figure"
import {
  DataTable,
  Section,
  type DataTableColumn,
} from "@/components/primitives"
import { toast } from "@/components/primitives/toast"
import { useAccountConnectors } from "@/features/accounts/api"
import { ConnectorStatus } from "@/features/accounts/connector-status"

import type { Property } from "./api"
import { useLinkPropertyLoan, useUnlinkPropertyLoan } from "./api"
import type { PropertyLoan } from "./figures"
import { loanName } from "./loans"

export function PropertyLoans({
  property,
  loans,
  onLinkLoan,
}: {
  property: Property
  loans: readonly PropertyLoan[]
  onLinkLoan: () => void
}) {
  const userId = useUserId()
  const unlink = useUnlinkPropertyLoan(userId)
  const link = useLinkPropertyLoan(userId)
  const connectors = useAccountConnectors(userId).data
  const linkButton = useRef<HTMLButtonElement>(null)
  const anyConnector = loans.some(
    (loan) => connectors?.byAccountId[loan.accountId] !== undefined
  )

  function unlinkLoan(loan: PropertyLoan) {
    const variables = {
      propertyId: property.propertyId,
      accountId: loan.accountId,
    }
    return unlink.mutateAsync(variables).then(
      () => {
        linkButton.current?.focus()
        toast.add({
          type: "success",
          title: `${loanName(loan)} unlinked`,
          actionProps: {
            children: "Undo",
            onClick: () => {
              link.mutate(variables)
            },
          },
        })
      },
      () => undefined
    )
  }

  return (
    <Section
      title="Loans"
      actions={
        <Button ref={linkButton} onClick={onLinkLoan}>
          Link loan
        </Button>
      }
    >
      {loans.length === 0 ? (
        <p>No linked loans yet</p>
      ) : (
        <DataTable<PropertyLoan>
          caption="Loans"
          rows={loans}
          rowKey={(loan) => loan.accountId}
          columns={(
            [
              {
                id: "loan",
                header: "Loan",
                rowHeader: true,
                cell: (loan) => (
                  <Link
                    to="/accounts/$accountId"
                    params={{ accountId: loan.accountId }}
                  >
                    {loanName(loan)}
                  </Link>
                ),
              },
              {
                id: "type",
                header: "Type",
                showFrom: "stacked",
                cell: (loan) => loan.account?.accountTypeName ?? "",
              },
              {
                id: "connection",
                header: "Connection",
                showFrom: "tight",
                cell: (loan) => {
                  const connector = connectors?.byAccountId[loan.accountId]
                  return connector === undefined ? null : (
                    <ConnectorStatus connector={connector} />
                  )
                },
              },
              {
                id: "balance",
                header: "Balance",
                numeric: true,
                cell: (loan) => (
                  <Figure value={loan.balance} emptyLabel="No exchange rate" />
                ),
              },
              {
                id: "unlink",
                header: <span data-slot="visually-hidden">Unlink</span>,
                cell: (loan) => (
                  <Button onClick={() => unlinkLoan(loan)}>
                    Unlink
                    <span data-slot="visually-hidden"> {loanName(loan)}</span>
                  </Button>
                ),
              },
            ] satisfies DataTableColumn<PropertyLoan>[]
          ).filter((column) => column.id !== "connection" || anyConnector)}
        />
      )}
    </Section>
  )
}
