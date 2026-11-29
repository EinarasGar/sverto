import type { LucideIcon } from "lucide-react"
import {
  BanknoteIcon,
  BitcoinIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CarIcon,
  ChartLineIcon,
  CreditCardIcon,
  HandCoinsIcon,
  HouseIcon,
  LandmarkIcon,
  PiggyBankIcon,
  WalletIcon,
} from "lucide-react"

// The Lucide match for each Material icon the mobile apps use (Android's
// AccountTypeVisuals.kt); ids are the `account_types` reference table.
const ACCOUNT_TYPE_ICONS: Record<number, LucideIcon> = {
  1: LandmarkIcon,
  2: PiggyBankIcon,
  3: ChartLineIcon,
  4: CreditCardIcon,
  5: WalletIcon,
  6: BriefcaseBusinessIcon,
  7: HouseIcon,
  8: HandCoinsIcon,
  9: Building2Icon,
  10: BitcoinIcon,
  11: BanknoteIcon,
  12: CarIcon,
}

export function AccountTypeIcon({ accountTypeId }: { accountTypeId: number }) {
  const Icon = ACCOUNT_TYPE_ICONS[accountTypeId] ?? LandmarkIcon
  return <Icon />
}
