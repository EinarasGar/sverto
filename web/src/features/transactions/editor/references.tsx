import { useMemo } from "react"

import type { AssetListing, AssetRef } from "@/lib/domain/refs"
import { assetDisplayName, assetLabel, listingDetail } from "@/lib/domain/refs"
import type { UserId } from "@/lib/query"
import { useAccountsSuspense } from "@/features/accounts/api"
import { useCategoryCatalogue } from "@/features/categories/api"
import { useCurrencyAssets } from "@/features/onboarding/currency-assets"
import { CategoryIcon } from "@/features/settings/category-icon"

import { AccountMark } from "../explore/account-mark"

import type { FieldOption } from "./fields"

export interface EditorReferences {
  readonly offersAccount: (accountId: string) => boolean
  readonly accountOptions: (selectedId: string | null) => readonly FieldOption[]
  readonly currencyOptions: readonly FieldOption[]
  readonly categoryOptions: readonly FieldOption[]
  readonly currencyById: Readonly<Record<number, AssetRef | undefined>>
  readonly suggestedCurrency: (accountId: string | null) => number | null
}

export function assetOption(
  asset: AssetRef & Partial<AssetListing>
): FieldOption {
  const label = assetLabel(asset)
  const name = assetDisplayName(asset)
  const subLabel = listingDetail(name === label ? null : name, asset)
  return {
    value: String(asset.assetId),
    label,
    ...(subLabel === undefined ? {} : { subLabel }),
  }
}

export function useEditorReferences(userId: UserId): EditorReferences {
  const accounts = useAccountsSuspense(userId)
  const catalogue = useCategoryCatalogue(userId)
  const currencies = useCurrencyAssets()

  return useMemo(() => {
    const currencyById: Record<number, AssetRef | undefined> = {}
    for (const currency of currencies) currencyById[currency.assetId] = currency

    return {
      offersAccount: (accountId) => accounts.byId[accountId]?.hidden === false,
      accountOptions: (selectedId) =>
        accounts.groups.flatMap((group) =>
          group.accounts
            .filter(
              (account) => !account.hidden || account.accountId === selectedId
            )
            .map((account) => ({
              value: account.accountId,
              label: account.name,
              group: group.label,
              media: (
                <span data-slot="ledger-account">
                  <AccountMark account={account} />
                </span>
              ),
              ...(account.accountTypeName === null
                ? {}
                : { keywords: [account.accountTypeName] }),
            }))
        ),
      categoryOptions: catalogue.groups.flatMap((group) =>
        group.categories.map((category) => ({
          value: String(category.id),
          label: category.name,
          group: group.type.name,
          media: (
            <span data-slot="row-icon">
              <CategoryIcon name={category.icon} />
            </span>
          ),
        }))
      ),
      currencyOptions: currencies.map(assetOption),
      currencyById,
      suggestedCurrency: (accountId) =>
        accountId === null
          ? null
          : (accounts.byId[accountId]?.suggestedCurrencyAssetId ?? null),
    }
  }, [accounts, catalogue, currencies])
}
