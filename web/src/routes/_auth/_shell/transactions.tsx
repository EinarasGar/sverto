import { useCallback, useEffect, useRef } from "react"
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"
import { EllipsisIcon } from "lucide-react"
import { z } from "zod"

import { useUserId } from "@/auth"
import { useShellWidth } from "@/components/layout/breakpoints"
import {
  RouteErrorPanel,
  RoutePending,
} from "@/components/layout/route-boundaries"
import { PageHeader } from "@/components/primitives"
import { accountsQueryOptions } from "@/features/accounts/api"
import { useAiFeaturesGate } from "@/features/ai-features"
import { categoriesQueryOptions } from "@/features/categories/api"
import {
  combinedLedgerInfiniteQueryOptions,
  LEDGER_PAGE_SIZE,
} from "@/features/transactions/api"
import {
  NEW_TRANSACTION,
  useTransactionEditor,
} from "@/features/transactions/editor"
import type {
  ExplorePatchSearch,
  ExploreSearchHistory,
  ExploreSearchPatch,
} from "@/features/transactions/explore"
import { ExploreScreen } from "@/features/transactions/explore"
import { GroupComposer, useGrouping } from "@/features/transactions/grouping"
import { quickUploadsQueryOptions } from "@/features/transactions/pending/api"
import { ReceiptUploadDialog, SNAP_A_RECEIPT } from "@/features/uploads"
import { warm } from "@/lib/query"

import { optionalText } from "../../-search"
import { warmScope } from "../../-warm"

const optionalDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)

// A list of ids reads as a number when it holds a single one.
const optionalList = z
  .union([z.string(), z.number()])
  .transform(String)
  .optional()
  .catch(undefined)

const transactionsSearchSchema = z.object({
  account: optionalText,
  asset: z.coerce.number().int().optional().catch(undefined),
  excludeLiabilities: z.boolean().optional().catch(undefined),
  category: optionalList,
  type: optionalText,
  from: optionalDay,
  to: optionalDay,
  q: optionalText,
  upload: z.enum(["receipt"]).optional().catch(undefined),
  tx: optionalText,
  expand: optionalText,
})

type TransactionsSearch = z.infer<typeof transactionsSearchSchema>

const SEARCH_KEYS = new Set(Object.keys(transactionsSearchSchema.shape))

const SCOPE_KEYS = [
  "q",
  "account",
  "asset",
  "excludeLiabilities",
  "category",
  "type",
  "from",
  "to",
] as const satisfies readonly (keyof ExploreSearchPatch)[]

type TransactionsPatch = ExploreSearchPatch & {
  readonly upload?: "receipt" | undefined
}

function changesScope(patch: TransactionsPatch): boolean {
  return SCOPE_KEYS.some((key) => key in patch)
}

function TransactionsPage({
  search,
  onPatch,
  onUploadOpenChange,
}: {
  search: TransactionsSearch
  onPatch: ExplorePatchSearch
  onUploadOpenChange: (open: boolean) => void
}) {
  const userId = useUserId()
  const editor = useTransactionEditor()
  const grouping = useGrouping(userId)
  const { runWithAiConsent, dialog: aiFeaturesDialog } =
    useAiFeaturesGate(userId)
  // A phone has room for one button beside the title, so the two secondary actions fold
  // into a menu there.
  const compact = useShellWidth() === "phone"
  const uploadReceipt = () => {
    runWithAiConsent(() => {
      onUploadOpenChange(true)
    })
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        actions={
          <>
            {compact ? (
              <Menu>
                <MenuTrigger aria-label="More actions">
                  <EllipsisIcon aria-hidden="true" />
                </MenuTrigger>
                <MenuContent className="min-w-44" align="end" sideOffset={4}>
                  <MenuItem onSelect={uploadReceipt}>{SNAP_A_RECEIPT}</MenuItem>
                  <MenuItem
                    onSelect={() => {
                      grouping.composer.openCreate()
                    }}
                  >
                    New group
                  </MenuItem>
                </MenuContent>
              </Menu>
            ) : (
              <>
                <Button onClick={uploadReceipt}>{SNAP_A_RECEIPT}</Button>
                <Button
                  onClick={() => {
                    grouping.composer.openCreate()
                  }}
                >
                  New group
                </Button>
              </>
            )}
            <Button
              data-variant="solid"
              onClick={() => {
                editor.openCreate()
              }}
            >
              {NEW_TRANSACTION}
            </Button>
          </>
        }
      />
      <ExploreScreen
        search={search}
        onPatch={onPatch}
        editor={editor}
        grouping={grouping}
      />

      <ReceiptUploadDialog
        userId={userId}
        open={search.upload === "receipt"}
        onOpenChange={onUploadOpenChange}
      />
      {aiFeaturesDialog}

      <GroupComposer
        userId={userId}
        controller={grouping.composer}
        actions={grouping.actions}
      />
    </>
  )
}

function TransactionsRoute() {
  const search = Route.useSearch()
  const navigate = useNavigate()
  const router = useRouter()
  const pushedSurface = useRef(false)

  // The router keeps keys the schema does not name, so old links are trimmed to the keys
  // the page still reads.
  useEffect(() => {
    const known = Object.entries(search).filter(([key]) => SEARCH_KEYS.has(key))
    if (known.length === Object.keys(search).length) return
    void navigate({
      to: "/transactions",
      search: Object.fromEntries(known) as TransactionsSearch,
      replace: true,
    })
  }, [search, navigate])

  const surfaceOpen = search.upload !== undefined || search.tx !== undefined
  useEffect(() => {
    if (!surfaceOpen) pushedSurface.current = false
  }, [surfaceOpen])

  const patchSearch = useCallback(
    (patch: TransactionsPatch, history: ExploreSearchHistory = "replace") => {
      const scope = changesScope(patch)
      if (history === "back" && pushedSurface.current && !scope) {
        pushedSurface.current = false
        router.history.back()
        return
      }
      pushedSurface.current = history === "push" && !scope
      void navigate({
        to: "/transactions",
        search: (previous) => ({ ...previous, ...patch }),
        replace: history !== "push",
        resetScroll: scope,
      })
    },
    [navigate, router]
  )

  const setUploadOpen = useCallback(
    (open: boolean) => {
      patchSearch(
        { upload: open ? ("receipt" as const) : undefined },
        open ? "push" : "back"
      )
    },
    [patchSearch]
  )

  return (
    <TransactionsPage
      search={search}
      onPatch={patchSearch}
      onUploadOpenChange={setUploadOpen}
    />
  )
}

export const Route = createFileRoute("/_auth/_shell/transactions")({
  validateSearch: transactionsSearchSchema,
  // Warms the unfiltered ledger only: reading the filters would re-run the loader on every
  // search keystroke.
  loader: async ({ context }) => {
    const scope = await warmScope(context)
    if (scope === null) return
    const { queryClient, userId } = scope
    warm([
      queryClient.ensureInfiniteQueryData(
        combinedLedgerInfiniteQueryOptions({
          userId,
          query: undefined,
          limit: LEDGER_PAGE_SIZE,
        })
      ),
      queryClient.ensureQueryData(categoriesQueryOptions(userId)),
      queryClient.ensureQueryData(accountsQueryOptions(userId)),
      queryClient.ensureQueryData(quickUploadsQueryOptions(userId)),
    ])
  },
  component: TransactionsRoute,
  errorComponent: RouteErrorPanel,
  pendingComponent: RoutePending,
})
