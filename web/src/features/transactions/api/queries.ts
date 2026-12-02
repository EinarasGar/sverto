import { useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

import type {
  AccountTransactionsPage,
  CombinedTransactionsPage,
  CounterpartiesPage,
  GetIndividualTransaction,
  GroupTransactionItem,
  IndividualTransactionsPage,
  MetadataLookupTables,
} from "@/api"
import {
  AccountPortfolioApiFactory,
  IndividualTransactionsApiFactory,
  TransactionGroupsApiFactory,
  TransactionsApiFactory,
} from "@/api"
import {
  assetQueryOptions,
  useDebouncedValue,
  type AssetDetail,
} from "@/features/assets/api"
import type { AssetRef } from "@/lib/domain/refs"
import { api, apiClient } from "@/lib/api"
import type { TransactionTypeTag } from "@/lib/domain/transaction-types"
import type {
  AccountId,
  AssetId,
  TransactionGroupId,
  TransactionId,
  UserId,
} from "@/lib/query"
import {
  apiQueryOptions,
  cursorInfiniteQueryOptions,
  flattenPages,
  offsetInfiniteQueryOptions,
  queryKeys,
  STALE_TIMES,
} from "@/lib/query"

import type { LedgerFilterToken, LedgerQueryPlan } from "./filters"
import { planLedgerQuery } from "./filters"
import type { LookupIndex } from "./lookup"
import {
  mergeLookupIndexes,
  missingDividendOrigins,
  toLookupIndex,
  withAssets,
} from "./lookup"
import {
  groupRowsByDay,
  toGroupRow,
  toLedgerRows,
  toTransactionRows,
} from "./normalise"
import type { LedgerDay, LedgerGroupRow, LedgerRow } from "./types"

export const LEDGER_PAGE_SIZE = 25

export interface LedgerQueryInput {
  readonly userId: UserId
  readonly tokens?: readonly LedgerFilterToken[]
  readonly limit?: number
  readonly keepPreviousPage?: boolean
  // Send every token to the whole-ledger listing, so they narrow it together.
  readonly combine?: boolean
}

export interface CombinedLedgerFilters {
  readonly accountIds?: readonly AccountId[] | undefined
  readonly assetId?: AssetId | undefined
  readonly categoryIds?: readonly number[] | undefined
  readonly types?: readonly TransactionTypeTag[] | undefined
  readonly dateFrom?: number | undefined
  readonly dateTo?: number | undefined
}

// An empty list is left off the request: it would otherwise read as "match nothing".
function listParam<T>(values: readonly T[] | undefined): T[] | undefined {
  return values === undefined || values.length === 0 ? undefined : [...values]
}

export function combinedLedgerInfiniteQueryOptions(input: {
  userId: UserId
  query: string | undefined
  filters?: CombinedLedgerFilters
  limit?: number
  keepPreviousPage?: boolean
}) {
  const limit = input.limit ?? LEDGER_PAGE_SIZE
  return cursorInfiniteQueryOptions({
    ...(input.keepPreviousPage === undefined
      ? {}
      : { keepPreviousPage: input.keepPreviousPage }),
    queryKey: queryKeys
      .user(input.userId)
      .transactions.combined({ limit, query: input.query, ...input.filters }),
    fetchPage: async ({
      cursor,
      signal,
    }): Promise<CombinedTransactionsPage> => {
      const response = await api(TransactionsApiFactory).getTransactions(
        input.userId,
        limit,
        cursor,
        undefined,
        undefined,
        input.query,
        listParam(input.filters?.accountIds),
        input.filters?.assetId,
        listParam(input.filters?.categoryIds),
        listParam(input.filters?.types),
        input.filters?.dateFrom,
        input.filters?.dateTo,
        { signal }
      )
      return response.data
    },
  })
}

export function individualLedgerInfiniteQueryOptions(input: {
  userId: UserId
  query: string | undefined
  limit?: number
}) {
  const limit = input.limit ?? LEDGER_PAGE_SIZE
  return cursorInfiniteQueryOptions({
    queryKey: queryKeys
      .user(input.userId)
      .transactions.individual.list({ limit, query: input.query }),
    fetchPage: async ({
      cursor,
      signal,
    }): Promise<IndividualTransactionsPage> => {
      const response = await api(
        IndividualTransactionsApiFactory
      ).getIndividualTransactions(
        input.userId,
        limit,
        cursor,
        undefined,
        undefined,
        input.query,
        { signal }
      )
      return response.data
    },
  })
}

// No `query`: the per-account handler accepts one and never searches on it.
export function accountLedgerInfiniteQueryOptions(input: {
  userId: UserId
  accountId: AccountId
  count?: number
  keepPreviousPage?: boolean
}) {
  const count = input.count ?? LEDGER_PAGE_SIZE
  return offsetInfiniteQueryOptions({
    ...(input.keepPreviousPage === undefined
      ? {}
      : { keepPreviousPage: input.keepPreviousPage }),
    queryKey: queryKeys
      .user(input.userId)
      .accounts.transactions(input.accountId, { count }),
    fetchPage: async ({ start, signal }): Promise<AccountTransactionsPage> => {
      const response = await api(
        AccountPortfolioApiFactory
      ).getAccountTransactions(
        input.userId,
        input.accountId,
        count,
        start,
        undefined,
        { signal }
      )
      return response.data
    },
  })
}

export function assetLedgerInfiniteQueryOptions(input: {
  userId: UserId
  assetId: AssetId
  accountId: AccountId | null
  excludeLiabilities: boolean
  count?: number
  keepPreviousPage?: boolean
}) {
  const count = input.count ?? LEDGER_PAGE_SIZE
  return offsetInfiniteQueryOptions({
    ...(input.keepPreviousPage === undefined
      ? {}
      : { keepPreviousPage: input.keepPreviousPage }),
    queryKey: queryKeys.user(input.userId).transactions.byAsset(input.assetId, {
      count,
      accountId: input.accountId,
      excludeLiabilities: input.excludeLiabilities,
    }),
    fetchPage: async ({ start, signal }): Promise<AccountTransactionsPage> => {
      const transactions = api(TransactionsApiFactory)
      const response =
        input.accountId === null
          ? await transactions.getAssetTransactions(
              input.userId,
              input.assetId,
              count,
              start,
              input.excludeLiabilities,
              { signal }
            )
          : await transactions.getAccountAssetTransactions(
              input.userId,
              input.accountId,
              input.assetId,
              count,
              start,
              input.excludeLiabilities,
              { signal }
            )
      return response.data
    },
  })
}

// The generated `getSingle` never fills `{transaction_id}` into its path (the utoipa
// annotation omits it), so this endpoint is called by hand.
export function transactionDetailQueryOptions(input: {
  userId: UserId
  transactionId: TransactionId
}) {
  return apiQueryOptions({
    queryKey: queryKeys
      .user(input.userId)
      .transactions.individual.detail(input.transactionId),
    staleTime: STALE_TIMES.short,
    fetch: async ({ signal }) => {
      const response = await apiClient.get<GetIndividualTransaction>(
        `/api/users/${encodeURIComponent(input.userId)}/transactions/individual/${encodeURIComponent(input.transactionId)}`,
        { signal }
      )
      return response.data
    },
  })
}

const COUNTERPARTY_PAGE_SIZE = 20
const COUNTERPARTY_SEARCH_DEBOUNCE_MS = 275

export function counterpartiesInfiniteQueryOptions(input: {
  userId: UserId
  query: string
}) {
  return cursorInfiniteQueryOptions({
    queryKey: queryKeys.user(input.userId).counterparties({
      limit: COUNTERPARTY_PAGE_SIZE,
      query: input.query,
    }),
    // A name can always be typed in full, so a failed lookup only costs the suggestions.
    meta: { suppressGlobalError: true },
    keepPreviousPage: true,
    // Refetched whenever a field mounts, so a name saved a moment ago is offered.
    staleTime: STALE_TIMES.realtime,
    fetchPage: async ({ cursor, signal }): Promise<CounterpartiesPage> => {
      const response = await api(TransactionsApiFactory).searchCounterparties(
        input.userId,
        COUNTERPARTY_PAGE_SIZE,
        cursor,
        undefined,
        undefined,
        input.query === "" ? undefined : input.query,
        { signal }
      )
      return response.data
    },
  })
}

export interface CounterpartySuggestions {
  readonly names: readonly string[]
  readonly pending: boolean
  readonly loadMore: (() => void) | undefined
}

// An empty query lists the most recently used names, so the field has something to offer
// before anything is typed.
export function useCounterpartySuggestions(
  userId: UserId,
  query: string
): CounterpartySuggestions {
  const typed = query.trim()
  const settled = useDebouncedValue(typed, COUNTERPARTY_SEARCH_DEBOUNCE_MS)
  const search = useInfiniteQuery(
    counterpartiesInfiniteQueryOptions({ userId, query: settled })
  )
  const answersTyped = settled === typed && !search.isPlaceholderData
  const names = useMemo(() => {
    const needle = typed.toLowerCase()
    return flattenPages(search.data).filter((name) => {
      const candidate = name.toLowerCase()
      if (candidate === needle) return false
      return answersTyped || candidate.includes(needle)
    })
  }, [search.data, typed, answersTyped])
  return {
    names,
    pending: search.isFetching || !answersTyped,
    loadMore: search.hasNextPage
      ? () => {
          if (!search.isFetchingNextPage) void search.fetchNextPage()
        }
      : undefined,
  }
}

export interface LedgerResult {
  readonly rows: readonly LedgerRow[]
  readonly days: readonly LedgerDay[]
  readonly lookup: LookupIndex
  readonly plan: LedgerQueryPlan
  readonly source: LedgerQueryPlan["source"]
  readonly loadedCount: number
  readonly unreviewedLoadedCount: number
  // Page 0 only: later pages count the rows still ahead of the cursor.
  readonly totalResults: number | undefined
  readonly isEmpty: boolean
  readonly isEmptyBecauseFiltered: boolean
  readonly isPending: boolean
  // The rows answer the previous query; a screen showing them owes a busy state.
  readonly isPlaceholder: boolean
  readonly isError: boolean
  readonly error: unknown
  readonly isFetchNextPageError: boolean
  readonly hasNextPage: boolean
  readonly isFetchingNextPage: boolean
  readonly isFetching: boolean
  readonly fetchNextPage: () => Promise<void>
  readonly refetch: () => void
}

function fetchedAssetRefs(
  results: readonly { data: AssetDetail | undefined }[]
): AssetRef[] {
  return results.flatMap(({ data }) =>
    data === undefined
      ? []
      : [
          {
            assetId: data.assetId,
            ticker: data.ticker,
            name: data.name,
            assetTypeId: data.assetType.id,
          },
        ]
  )
}

export function useLedger(input: LedgerQueryInput): LedgerResult {
  const plan = useMemo(
    () => planLedgerQuery(input.tokens ?? [], { combine: input.combine }),
    [input.tokens, input.combine]
  )
  const filters = useMemo(
    (): CombinedLedgerFilters => ({
      accountIds: plan.accountIds,
      assetId: plan.assetId ?? undefined,
      categoryIds: plan.categoryIds,
      types: plan.types,
      dateFrom: plan.dateFrom ?? undefined,
      dateTo: plan.dateTo ?? undefined,
    }),
    [plan]
  )
  const combined = useInfiniteQuery({
    ...combinedLedgerInfiniteQueryOptions({
      userId: input.userId,
      query: plan.query,
      filters,
      limit: input.limit,
      keepPreviousPage: input.keepPreviousPage === true,
    }),
    enabled: plan.source === "combined",
  })

  const accountScoped = useInfiniteQuery({
    ...accountLedgerInfiniteQueryOptions({
      userId: input.userId,
      accountId: plan.accountId ?? "",
      count: input.limit,
      keepPreviousPage: input.keepPreviousPage === true,
    }),
    enabled: plan.source === "account",
  })

  const assetScoped = useInfiniteQuery({
    ...assetLedgerInfiniteQueryOptions({
      userId: input.userId,
      assetId: plan.assetId ?? 0,
      accountId: plan.accountId,
      excludeLiabilities: plan.excludeLiabilities,
      count: input.limit,
      keepPreviousPage: input.keepPreviousPage === true,
    }),
    enabled: plan.source === "asset",
  })

  const scoped = plan.source === "asset" ? assetScoped : accountScoped
  const active = plan.source === "combined" ? combined : scoped

  const loaded = useMemo(() => {
    if (plan.source !== "combined") {
      const pages = scoped.data?.pages ?? []
      const items = pages.flatMap((page) => page.results)
      return {
        lookup: mergeLookupIndexes(
          pages.map((page) => toLookupIndex(page.lookup_tables))
        ),
        toRows: (lookup: LookupIndex): LedgerRow[] =>
          toTransactionRows(items, lookup),
        totalResults: pages[0]?.total_results,
      }
    }

    const pages = combined.data?.pages ?? []
    const items = pages.flatMap((page) => page.results)
    return {
      lookup: mergeLookupIndexes(
        pages.map((page) => toLookupIndex(page.lookup_tables))
      ),
      toRows: (lookup: LookupIndex): LedgerRow[] => toLedgerRows(items, lookup),
      totalResults: pages[0]?.total_results ?? undefined,
    }
  }, [combined.data, scoped.data, plan.source])

  const pageRows = useMemo(() => loaded.toRows(loaded.lookup), [loaded])
  const missingOrigins = useMemo(
    () => missingDividendOrigins(pageRows, loaded.lookup),
    [pageRows, loaded.lookup]
  )
  const origins = useQueries({
    queries: missingOrigins.map((assetId) => {
      const options = assetQueryOptions(assetId)
      return {
        ...options,
        meta: { ...options.meta, suppressGlobalError: true },
      }
    }),
    combine: fetchedAssetRefs,
  })
  const lookup = useMemo(
    () => withAssets(loaded.lookup, origins),
    [loaded.lookup, origins]
  )
  const rows = useMemo(
    () => (lookup === loaded.lookup ? pageRows : loaded.toRows(lookup)),
    [lookup, loaded, pageRows]
  )
  const { totalResults } = loaded

  // A day's net is that of one account only while the list shows exactly one.
  const netAccountId =
    plan.accountIds.length === 1 ? (plan.accountIds[0] ?? null) : null
  const days = useMemo(
    () => groupRowsByDay(rows, netAccountId),
    [rows, netAccountId]
  )
  const unreviewedLoadedCount = useMemo(
    () => rows.filter((row) => row.isUnreviewed).length,
    [rows]
  )

  const isEmpty = !active.isPending && rows.length === 0

  return {
    rows,
    days,
    lookup,
    plan,
    source: plan.source,
    loadedCount: rows.length,
    unreviewedLoadedCount,
    totalResults: totalResults ?? undefined,
    isEmpty,
    isEmptyBecauseFiltered: isEmpty && plan.isFiltered,
    isPending: active.isPending,
    isPlaceholder: active.isPlaceholderData,
    isError: active.isError,
    error: active.error,
    isFetchNextPageError: active.isFetchNextPageError,
    hasNextPage: active.hasNextPage,
    isFetchingNextPage: active.isFetchingNextPage,
    isFetching: active.isFetching,
    fetchNextPage: async () => {
      await active.fetchNextPage()
    },
    refetch: () => {
      void active.refetch()
    },
  }
}

export interface TransactionDetail {
  readonly lookup: LookupIndex
  readonly raw: GetIndividualTransaction
}

export function useTransactionDetail(input: {
  userId: UserId
  transactionId: TransactionId
  enabled?: boolean
}) {
  // The server answers 500 for an id it does not hold, so a retry only delays "not found".
  const query = useQuery({
    ...transactionDetailQueryOptions(input),
    retry: false,
    ...(input.enabled === undefined ? {} : { enabled: input.enabled }),
  })

  const detail = useMemo<TransactionDetail | undefined>(() => {
    if (query.data === undefined) return undefined
    return {
      lookup: toLookupIndex(query.data.lookup_tables),
      raw: query.data,
    }
  }, [query.data])

  return {
    detail,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    isFetching: query.isFetching,
    refetch: () => {
      void query.refetch()
    },
  }
}

const GROUP_LOOKUP_PAGE_SIZE = 100

interface FoundGroup {
  readonly results: GroupTransactionItem[]
  readonly lookup_tables: MetadataLookupTables
}

// No endpoint answers one group by id, so the group listing is read until it turns up. The
// result keeps the page shape so the ledger's cache writes reach it too.
export function transactionGroupQueryOptions(input: {
  userId: UserId
  groupId: TransactionGroupId
}) {
  return apiQueryOptions({
    queryKey: [
      ...queryKeys.user(input.userId).transactions.groups.all(),
      "detail",
      input.groupId,
    ] as const,
    staleTime: STALE_TIMES.short,
    fetch: async ({ signal }): Promise<FoundGroup> => {
      let cursor: string | undefined
      for (;;) {
        const { data: page } = await api(
          TransactionGroupsApiFactory
        ).getTransactionGroups(
          input.userId,
          GROUP_LOOKUP_PAGE_SIZE,
          cursor,
          undefined,
          undefined,
          undefined,
          { signal }
        )
        const found = page.results.find(
          (group) => group.group_id === input.groupId
        )
        if (found !== undefined) {
          return {
            results: [{ item_type: "group", ...found } as GroupTransactionItem],
            lookup_tables: page.lookup_tables,
          }
        }
        if (!page.has_more || !page.next_cursor) {
          return { results: [], lookup_tables: page.lookup_tables }
        }
        cursor = page.next_cursor
      }
    },
  })
}

export function useTransactionGroup(input: {
  userId: UserId
  groupId: TransactionGroupId
  enabled: boolean
}): { group: LedgerGroupRow | null | undefined; isError: boolean } {
  const query = useQuery({
    ...transactionGroupQueryOptions(input),
    enabled: input.enabled,
  })
  const group = useMemo(() => {
    if (query.data === undefined) return undefined
    const [item] = query.data.results
    if (item === undefined) return null
    return toGroupRow(item, toLookupIndex(query.data.lookup_tables))
  }, [query.data])
  return { group, isError: query.isError }
}
