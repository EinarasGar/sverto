import { useCallback, useId, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { useUserId } from "@/auth"
import { useShellWidth } from "@/components/layout/breakpoints"
import { ErrorStateFor } from "@/components/layout/error-states"
import { PanelBoundary } from "@/components/layout/route-boundaries"
import { Stack, type PickerOption } from "@/components/primitives"
import { useAccounts } from "@/features/accounts/api"
import { categoriesQueryOptions } from "@/features/categories/api"
import { holdingsQueryOptions, useBaseAssetId } from "@/features/portfolio/api"
import type { Category } from "@/lib/domain/refs"
import { assetLabel } from "@/lib/domain/refs"
import {
  TRANSACTION_TYPES,
  transactionTypeName,
} from "@/lib/domain/transaction-types"

import type {
  LedgerGroupRow,
  LedgerResult,
  LedgerTransactionRow,
  VisibilityIntent,
  VisibilitySubject,
} from "../api"
import {
  inverseIntent,
  isGroupRow,
  useApplyVisibility,
  useDeleteTransactions,
  useLedger,
  useTransactionGroup,
  writtenSubjects,
} from "../api"
import type { DrawerCursor, DrawerCursorOptions } from "../drawer"
import {
  TransactionPanel,
  useDrawerCursor,
  visibilityChangedToast,
} from "../drawer"
import type { TransactionEditorController } from "../editor"
import type { GroupingSurface } from "../grouping"
import { GroupPickerDialog, groupingActionFor } from "../grouping"
import { PendingSection } from "../pending"

import { useCategoryNames } from "./category-names"
import { LedgerFooter, LedgerTable } from "./ledger-table"
import { transactionRowIndex, visibleTransactionIds } from "./ledger-days"
import { ledgerEmptyState } from "./presentation"
import type { FilterOption } from "./query-bar"
import {
  AssetFilter,
  DateRangeFilter,
  FiltersButton,
  MultiFilter,
  SearchField,
} from "./query-bar"
import {
  selectionActions,
  selectionTargets,
  useLedgerSelection,
  visibilitySubjects,
} from "./selection"
import { SelectionBar } from "./selection-bar"
import {
  LedgerEmpty,
  LedgerFilteredEmpty,
  LedgerLoading,
  LedgerSearchEmpty,
} from "./states"
import type { ExplorePatchSearch, ExploreSearch } from "./tokens"
import {
  buildLedgerTokens,
  CLEARED_SEARCH,
  readKeys,
  useTokenLabels,
  writeKeys,
} from "./tokens"

const NO_SELECTION: ReadonlySet<string> = new Set()

const TYPE_OPTIONS: readonly FilterOption[] = TRANSACTION_TYPES.map((type) => ({
  value: type,
  label: transactionTypeName(type),
}))

function LedgerBody({
  ledger,
  grouping,
  onPatch,
  cursor,
  categoryName,
  expanded,
  onToggleExpanded,
  onAdd,
  scopedAccountId,
}: {
  scopedAccountId: string | undefined
  ledger: LedgerResult
  grouping: GroupingSurface
  onPatch: ExplorePatchSearch
  cursor: DrawerCursor
  categoryName: (category: Category) => string
  expanded: ReadonlySet<string>
  onToggleExpanded: (rowId: string) => void
  onAdd: () => void
}) {
  const userId = useUserId()
  const width = useShellWidth()
  const selection = useLedgerSelection()
  const visibility = useApplyVisibility(userId)
  const removal = useDeleteTransactions(userId)
  const canSelect = width !== "phone"

  const targets = useMemo(
    () =>
      selectionTargets(ledger.rows, canSelect ? selection.ids : NO_SELECTION),
    [ledger.rows, selection.ids, canSelect]
  )
  const actions = useMemo(() => selectionActions(targets), [targets])
  const groupingAction = useMemo(
    () =>
      ledger.source === "combined"
        ? groupingActionFor(targets.rows)
        : ({ kind: "none" } as const),
    [targets.rows, ledger.source]
  )

  const subjectsById = useMemo(() => {
    const index = new Map<string, VisibilitySubject>()
    for (const subject of visibilitySubjects(ledger.rows)) {
      index.set(subject.transactionId, subject)
    }
    return index
  }, [ledger.rows])

  const applyWithUndo = (
    subjects: readonly VisibilitySubject[],
    intent: VisibilityIntent
  ) => {
    visibility.applyIntent(subjects, intent, {
      onSuccess: (plan) => {
        const written = writtenSubjects(plan)
        visibilityChangedToast({
          intent: plan.intent,
          count: written.length,
          onUndo: () => {
            visibility.applyIntent(written, inverseIntent(plan.intent))
          },
        })
      },
    })
  }

  if (ledger.isPending) return <LedgerLoading />
  if (ledger.isError && ledger.rows.length === 0) {
    return <ErrorStateFor error={ledger.error} onRetry={ledger.refetch} />
  }

  const emptiness = ledgerEmptyState(ledger.isEmpty, ledger.plan)
  if (emptiness === "no-data") return <LedgerEmpty onAdd={onAdd} />
  if (emptiness === "filtered") {
    const searchOnly =
      ledger.source === "combined" &&
      ledger.plan.appliedTokens.every((token) => token.key === "text")
    return searchOnly ? (
      <LedgerSearchEmpty
        query={ledger.plan.query ?? ""}
        onClear={() => {
          onPatch({ q: undefined })
        }}
      />
    ) : (
      <LedgerFilteredEmpty
        onClear={() => {
          onPatch(CLEARED_SEARCH)
        }}
      />
    )
  }

  return (
    <>
      <SelectionBar
        targets={targets}
        actions={actions}
        grouping={groupingAction}
        isPending={visibility.isPending || removal.isPending}
        onGroup={() => {
          if (groupingAction.kind === "create") {
            grouping.composer.openCreate(groupingAction.members)
          }
          if (groupingAction.kind === "add") {
            grouping.composer.openAdd(
              groupingAction.group,
              groupingAction.members
            )
          }
          selection.clear()
        }}
        onMarkReviewed={() => {
          applyWithUndo(targets.subjects, actions.review.intent)
          selection.clear()
        }}
        onDelete={() => {
          removal.mutate({
            transactionIds: targets.transactionIds,
            groupIds: targets.groupIds,
          })
          selection.clear()
        }}
        onClear={selection.clear}
      />
      <LedgerTable
        days={ledger.days}
        selection={canSelect ? selection : null}
        categoryName={categoryName}
        onMarkReviewed={(transactionId) => {
          const subject = subjectsById.get(transactionId)
          if (subject !== undefined) applyWithUndo([subject], "markReviewed")
        }}
        onOpenTransaction={cursor.open}
        onOpenGroup={cursor.open}
        openId={cursor.transactionId}
        expanded={expanded}
        onToggleExpanded={onToggleExpanded}
        oldestDayIsPartial={ledger.hasNextPage}
        scopedAccountId={scopedAccountId}
      />
      <LedgerFooter
        loadedCount={ledger.loadedCount}
        totalResults={ledger.totalResults}
        hasNextPage={ledger.hasNextPage}
        isFetchingNextPage={ledger.isFetchingNextPage}
        loadFailed={ledger.isFetchNextPageError}
        onLoadMore={ledger.fetchNextPage}
      />
    </>
  )
}

export function ExploreScreen({
  search,
  onPatch,
  editor,
  grouping,
}: {
  search: ExploreSearch
  onPatch: ExplorePatchSearch
  editor: TransactionEditorController
  grouping: GroupingSurface
}) {
  const userId = useUserId()
  const labels = useTokenLabels(search.asset)
  const tokens = useMemo(
    () => buildLedgerTokens(search, labels),
    [search, labels]
  )
  const ledger = useLedger({
    userId,
    tokens,
    keepPreviousPage: true,
    combine: true,
  })
  const categoryNames = useCategoryNames(userId)
  const accounts = useAccounts(userId)
  const categories = useQuery(categoriesQueryOptions(userId))
  const accountOptions = useMemo(
    (): FilterOption[] =>
      (accounts.data?.accounts ?? []).map((account) => ({
        value: account.accountId,
        label: account.name,
      })),
    [accounts.data]
  )
  const categoryOptions = useMemo(
    (): FilterOption[] =>
      (categories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    [categories.data]
  )
  // Every asset the user has held, which is every asset a transaction of theirs can be in.
  const baseAssetId = useBaseAssetId()
  const holdings = useQuery({
    ...holdingsQueryOptions({
      userId,
      defaultAssetId: baseAssetId ?? 0,
      includeZeroBalances: true,
    }),
    enabled: baseAssetId !== null,
  })
  const assetOptions = useMemo((): PickerOption[] => {
    const options = (holdings.data?.byAsset ?? []).flatMap((entry) =>
      entry.asset === null
        ? []
        : [
            {
              value: String(entry.assetId),
              label: assetLabel(entry.asset),
              ...(entry.asset.name === null
                ? {}
                : { subLabel: entry.asset.name }),
            },
          ]
    )
    return options.sort((a, b) => a.label.localeCompare(b.label))
  }, [holdings.data])
  const filterCount = [
    search.account,
    search.asset,
    search.category,
    search.type,
    search.from ?? search.to,
  ].filter((value) => value !== undefined).length
  const selectedAccounts = [...readKeys(search.account)]
  const scopedAccountId =
    selectedAccounts.length === 1 ? selectedAccounts[0] : undefined
  const filterPanelId = useId()
  const [filtersOpen, setFiltersOpen] = useState(filterCount > 0)
  const assetName =
    search.asset === undefined ? null : labels.assetName(search.asset)
  const scopedAssetLabel =
    assetName === null ? null : `Asset: ${assetName}, excluding liabilities`
  const expanded = useMemo(() => readKeys(search.expand), [search.expand])
  const [addingToGroup, setAddingToGroup] = useState<string | null>(null)

  const categoryName = useCallback(
    (category: Category) => categoryNames(category.id) ?? category.name,
    [categoryNames]
  )

  const visibleIds = useMemo(
    () => visibleTransactionIds(ledger.days, expanded),
    [ledger.days, expanded]
  )
  const rowsById = useMemo(
    () => transactionRowIndex(ledger.days),
    [ledger.days]
  )

  const changeOpenTransaction = useCallback<DrawerCursorOptions["onChange"]>(
    (transactionId, history) => {
      onPatch({ tx: transactionId ?? undefined }, history)
    },
    [onPatch]
  )
  const paging = useMemo(
    () => ({ hasMore: ledger.hasNextPage, loadMore: ledger.fetchNextPage }),
    [ledger.hasNextPage, ledger.fetchNextPage]
  )
  const cursor = useDrawerCursor(visibleIds, {
    transactionId: search.tx ?? null,
    onChange: changeOpenTransaction,
    paging,
  })

  const groupsById = useMemo(() => {
    const index = new Map<string, LedgerGroupRow>()
    for (const row of ledger.rows) {
      if (isGroupRow(row)) index.set(row.groupId, row)
    }
    return index
  }, [ledger.rows])

  const openId = cursor.transactionId
  const openGroup = openId === null ? null : (groupsById.get(openId) ?? null)
  const openRow = openId === null ? null : (rowsById[openId] ?? null)
  const openRowGroup =
    openRow?.groupId === null || openRow?.groupId === undefined
      ? null
      : (groupsById.get(openRow.groupId) ?? null)

  // An id the loaded rows do not hold may be a group further back: that is looked up
  // first, since the transaction endpoint answers a group id with a server error.
  const unresolved = openId !== null && openRow === null && openGroup === null
  const lookup = useTransactionGroup({
    userId,
    groupId: openId ?? "",
    enabled: unresolved && !ledger.isPending,
  })
  const shownGroup = openGroup ?? (unresolved ? (lookup.group ?? null) : null)
  const lookupSettled = !unresolved || lookup.group === null || lookup.isError
  const panelTransactionId =
    shownGroup === null && lookupSettled ? openId : null

  const toggleExpanded = useCallback(
    (rowId: string) => {
      const next = new Set(expanded)
      if (next.has(rowId)) {
        next.delete(rowId)
      } else {
        next.add(rowId)
      }
      onPatch({ expand: writeKeys(next) })
    },
    [expanded, onPatch]
  )

  const filtered = ledger.source !== "combined"
  const showFind = !(
    ledger.isEmpty &&
    !ledger.isError &&
    (filtered || !ledger.plan.isFiltered)
  )

  return (
    <div data-slot="explore">
      <Stack gap={4}>
        <PendingSection userId={userId} />
        {showFind ? (
          <>
            <div data-slot="ledger-toolbar">
              {filtered ? null : (
                <SearchField
                  query={search.q}
                  onQueryChange={(q) => {
                    onPatch({ q })
                  }}
                />
              )}
              <div data-slot="ledger-filters">
                <FiltersButton
                  assetLabel={filtered ? scopedAssetLabel : null}
                  count={filterCount}
                  open={filtered ? null : filtersOpen}
                  panelId={filterPanelId}
                  onToggle={() => {
                    setFiltersOpen((previous) => !previous)
                  }}
                  onClear={() => {
                    onPatch({ ...CLEARED_SEARCH, q: search.q })
                  }}
                />
              </div>
            </div>
            {filtered || !filtersOpen ? null : (
              <div id={filterPanelId} data-slot="ledger-filter-panel">
                <MultiFilter
                  label="Account"
                  placeholder="Any account"
                  options={accountOptions}
                  value={[...readKeys(search.account)]}
                  onValueChange={(next) => {
                    onPatch({ account: writeKeys(new Set(next)) })
                  }}
                />
                <AssetFilter
                  options={assetOptions}
                  value={search.asset}
                  onValueChange={(asset) => {
                    onPatch({ asset, excludeLiabilities: undefined })
                  }}
                />
                <MultiFilter
                  label="Category"
                  placeholder="Any category"
                  options={categoryOptions}
                  value={[...readKeys(search.category)]}
                  onValueChange={(next) => {
                    onPatch({ category: writeKeys(new Set(next)) })
                  }}
                />
                <MultiFilter
                  label="Type"
                  placeholder="Any type"
                  options={TYPE_OPTIONS}
                  value={[...readKeys(search.type)]}
                  onValueChange={(next) => {
                    onPatch({ type: writeKeys(new Set(next)) })
                  }}
                />
                <DateRangeFilter
                  from={search.from}
                  to={search.to}
                  onValueChange={(range) => {
                    onPatch({ from: range?.from, to: range?.to })
                  }}
                />
              </div>
            )}
          </>
        ) : null}

        <div data-slot="ledger" aria-busy={ledger.isPlaceholder}>
          <Stack gap={4}>
            {ledger.isPlaceholder ? <p role="status">Loading results</p> : null}
            <PanelBoundary pending={<LedgerLoading />}>
              <LedgerBody
                ledger={ledger}
                grouping={grouping}
                onPatch={onPatch}
                cursor={cursor}
                categoryName={categoryName}
                expanded={expanded}
                onToggleExpanded={toggleExpanded}
                scopedAccountId={scopedAccountId}
                onAdd={() => {
                  editor.openCreate()
                }}
              />
            </PanelBoundary>
          </Stack>
        </div>

        <TransactionPanel
          userId={userId}
          editor={editor}
          view={{
            transactionId: panelTransactionId,
            groupRow: shownGroup,
            open: cursor.isOpen,
            row: openRow,
            onOpenTransaction: (transactionId) => {
              cursor.open(transactionId)
            },
            group: {
              label: openRowGroup?.description.primary ?? null,
              isWriting:
                grouping.actions.isRemoving || grouping.actions.isAdding,
              ...(filtered
                ? {}
                : {
                    onAddToGroup: (row: LedgerTransactionRow) => {
                      setAddingToGroup(row.transactionId)
                    },
                  }),
              onAddChild: (subject) => {
                grouping.composer.openAdd(subject)
              },
              onRemoveChild: (child, subject) => {
                grouping.actions.removeFromGroup(child, subject)
              },
              ...(openRowGroup === null
                ? {}
                : {
                    onRemoveFromGroup: (row) => {
                      grouping.actions.removeFromGroup(row, openRowGroup)
                      cursor.close()
                    },
                  }),
            },
            onOpenChange: (open) => {
              if (open) return
              cursor.close()
            },
            ...(cursor.hasPlace
              ? {
                  cursor: {
                    position: cursor.position,
                    total: cursor.total,
                    totalIsLowerBound: cursor.totalIsLowerBound,
                    canStepBack: cursor.canStepBack,
                    canStepForward: cursor.canStepForward,
                    isLoadingMore: cursor.isLoadingMore,
                    onStep: cursor.step,
                  },
                }
              : {}),
          }}
        />

        <GroupPickerDialog
          userId={userId}
          row={
            addingToGroup === null ? null : (rowsById[addingToGroup] ?? null)
          }
          open={addingToGroup !== null}
          actions={grouping.actions}
          onOpenChange={(open) => {
            if (!open) setAddingToGroup(null)
          }}
        />
      </Stack>
    </div>
  )
}
