import { Fragment, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { InboxIcon } from "lucide-react"

import { useUserId } from "@/auth"
import { importSessionsQueryOptions } from "@/features/imports/api"
import {
  isReceiptReady,
  useHeldTransactions,
  useQuickUploads,
} from "@/features/transactions/pending/api"
import { countOf } from "@/lib/format"

interface WaitingItem {
  key: string
  link: ReactNode
}

export function NeedsYouStrip() {
  const userId = useUserId()
  const receipts =
    useQuickUploads(userId).data?.filter(isReceiptReady).length ?? 0
  const duplicates = useHeldTransactions(userId).length
  const imports = useQuery(importSessionsQueryOptions(userId)).data ?? []
  const importsToAnswer = imports.filter(
    (session) => session.status === "needs_input"
  ).length
  const importsToReview = imports.filter(
    (session) => session.status === "proposal_ready"
  ).length

  const items: WaitingItem[] = []
  if (receipts > 0) {
    items.push({
      key: "receipts",
      link: (
        <Link to="/transactions">
          {countOf(receipts, "receipt ready", "receipts ready")}
        </Link>
      ),
    })
  }
  if (duplicates > 0) {
    items.push({
      key: "duplicates",
      link: (
        <Link to="/transactions">
          {countOf(duplicates, "possible duplicate")}
        </Link>
      ),
    })
  }
  if (importsToAnswer > 0) {
    items.push({
      key: "imports-to-answer",
      link: (
        <Link to="/imports">
          {countOf(
            importsToAnswer,
            "import needs your input",
            "imports need your input"
          )}
        </Link>
      ),
    })
  }
  if (importsToReview > 0) {
    items.push({
      key: "imports-to-review",
      link: (
        <Link to="/imports">
          {countOf(
            importsToReview,
            "import ready to review",
            "imports ready to review"
          )}
        </Link>
      ),
    })
  }
  if (items.length === 0) return null

  return (
    <div role="status" data-slot="alert">
      <InboxIcon />
      <div data-slot="alert-title">Waiting for you</div>
      <div data-slot="alert-description">
        {items.map((item, index) => (
          <Fragment key={item.key}>
            {index > 0 ? " · " : null}
            {item.link}
          </Fragment>
        ))}
      </div>
    </div>
  )
}
