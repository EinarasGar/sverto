import {
  ArrowDownToLineIcon,
  ArrowLeftRightIcon,
  ArrowUpFromLineIcon,
  BoxesIcon,
  CoinsIcon,
  GiftIcon,
  HandCoinsIcon,
  LandmarkIcon,
  PackageMinusIcon,
  PackagePlusIcon,
  PercentIcon,
  ReceiptIcon,
  Repeat2Icon,
  ReplaceIcon,
  ShoppingCartIcon,
  type LucideIcon,
} from "lucide-react"

import type { TransactionTypeTag } from "@/lib/domain/transaction-types"

// The icon a type carries wherever it is named: on its ledger rows and in the editor.
export const TYPE_ICONS: Record<TransactionTypeTag, LucideIcon> = {
  regular: ReceiptIcon,
  account_fees: PercentIcon,
  interest: LandmarkIcon,
  cash_transfer_in: ArrowDownToLineIcon,
  cash_transfer_out: ArrowUpFromLineIcon,
  cash_balance_transfer: ArrowLeftRightIcon,
  currency_exchange: Repeat2Icon,
  asset_transfer_in: PackagePlusIcon,
  asset_transfer_out: PackageMinusIcon,
  asset_balance_transfer: BoxesIcon,
  asset_purchase: ShoppingCartIcon,
  asset_sale: HandCoinsIcon,
  asset_trade: ReplaceIcon,
  cash_dividend: CoinsIcon,
  asset_dividend: GiftIcon,
}
