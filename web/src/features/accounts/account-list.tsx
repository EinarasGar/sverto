import { useId, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { ArchiveIcon, ChevronRightIcon } from "lucide-react"

import { Figure } from "@/components/figure"
import { Stack } from "@/components/primitives"
import { countOf, formatDateStamp } from "@/lib/format"

import type { AccountBalance } from "./api"
import { PENDING_ACCOUNT_ID } from "./api"
import { AccountTypeIcon } from "./account-type-icon"
import { connectorProblem, valuedSum } from "./presentation"
import type { AccountGroup, AccountIndexRow } from "./rows"

function ValueFigure({
  account,
}: {
  account: { value: number; holdingCount: number; ratelessCount: number }
}) {
  return (
    <Figure
      value={valuedSum(
        account.value,
        account.holdingCount,
        account.ratelessCount
      )}
      emptyLabel="No exchange rate"
    />
  )
}

function description(
  account: AccountIndexRow,
  syncedUpTo: string | null
): ReactNode[] {
  const loanCount = account.property?.loanAccountIds.length ?? 0
  const parts: ReactNode[] = [
    syncedUpTo,
    account.accountTypeName,
    loanCount > 0 ? `equity after ${countOf(loanCount, "loan")}` : null,
  ].filter((part) => part !== null && part !== "")
  return parts.flatMap((part, index) => (index === 0 ? [part] : [" · ", part]))
}

// The value already has the ownership share applied; the note sits under it so it is
// clear the figure is the user's part, not the whole account.
function ShareNote({ account }: { account: AccountIndexRow }) {
  if (!account.isJoint) return null
  return (
    <span data-slot="item-value-note">
      <Pause />
      your{" "}
      <Figure
        value={account.ownershipSharePercent}
        kind="percent"
        scale="percent"
        decimals={0}
      />{" "}
      share
    </span>
  )
}

// The row is one link, so its accessible name is all of its text run together; a hidden
// comma gives screen readers a pause between name, details and value.
function Pause() {
  return <span data-slot="visually-hidden">, </span>
}

function ItemBody({
  media,
  title,
  badge,
  details,
  value,
  chevron,
}: {
  media: ReactNode
  title: string
  badge?: ReactNode
  details: ReactNode[]
  value: ReactNode
  chevron: boolean
}) {
  return (
    <>
      <div data-slot="item-media" data-variant="icon">
        {media}
      </div>
      <div data-slot="item-content">
        <div data-slot="item-title">
          {title}
          {badge === undefined ? null : (
            <>
              <Pause />
              {badge}
            </>
          )}
        </div>
        {details.length === 0 ? null : (
          <p data-slot="item-description">
            <Pause />
            {details}
          </p>
        )}
      </div>
      <div data-slot="item-actions">
        <div data-slot="item-value">
          <Pause />
          {value}
        </div>
        {chevron ? <ChevronRightIcon className="size-4" /> : null}
      </div>
    </>
  )
}

function AccountItem({ account }: { account: AccountIndexRow }) {
  const problem =
    account.connector === null ? null : connectorProblem(account.connector)
  const body = (chevron: boolean) => (
    <ItemBody
      media={<AccountTypeIcon accountTypeId={account.accountTypeId} />}
      title={account.name}
      badge={
        problem === null ? undefined : (
          <span
            data-slot="badge"
            data-variant={problem.blocking ? "destructive" : "outline"}
          >
            {problem.label}
          </span>
        )
      }
      details={description(
        account,
        problem?.syncedThrough === null || problem === null
          ? null
          : `Synced up to ${formatDateStamp(new Date(problem.syncedThrough))}`
      )}
      value={
        <>
          <ValueFigure account={account} />
          <ShareNote account={account} />
        </>
      }
      chevron={chevron}
    />
  )
  if (account.accountId === PENDING_ACCOUNT_ID) {
    return (
      <div data-slot="item" data-size="sm">
        {body(false)}
      </div>
    )
  }
  return account.property === null ? (
    <Link
      to="/accounts/$accountId"
      params={{ accountId: account.accountId }}
      data-slot="item"
      data-size="sm"
    >
      {body(true)}
    </Link>
  ) : (
    <Link
      to="/properties/$propertyId"
      params={{ propertyId: account.property.propertyId }}
      data-slot="item"
      data-size="sm"
    >
      {body(true)}
    </Link>
  )
}

function AccountGroupSection({
  group,
  children,
}: {
  group: AccountGroup
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <section data-slot="account-group" aria-labelledby={headingId}>
      <div data-slot="account-group-header">
        <h2 id={headingId}>{group.label}</h2>
        <span data-slot="account-group-total">
          <Figure value={group.total} emptyLabel="No exchange rate" />
        </span>
      </div>
      <ul data-slot="account-rows">{children}</ul>
    </section>
  )
}

export function AccountList({
  groups,
  toRow,
}: {
  groups: readonly AccountGroup[]
  toRow: (account: AccountBalance) => AccountIndexRow
}) {
  return (
    <Stack gap={6}>
      {groups.map((group) => (
        <AccountGroupSection key={group.id} group={group}>
          {group.kind === "class"
            ? group.accounts.map((account) => (
                <li key={account.accountId}>
                  <AccountItem account={toRow(account)} />
                </li>
              ))
            : group.accounts.map((account) => (
                <li key={account.accountId}>
                  <div data-slot="item" data-size="sm">
                    <ItemBody
                      media={<ArchiveIcon />}
                      title={account.name}
                      details={[]}
                      value={<ValueFigure account={account} />}
                      chevron={false}
                    />
                  </div>
                </li>
              ))}
        </AccountGroupSection>
      ))}
    </Stack>
  )
}
