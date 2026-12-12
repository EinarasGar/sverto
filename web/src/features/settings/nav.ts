export const SETTINGS_SECTIONS = [
  "general",
  "accounts",
  "categories",
  "connections",
  "myra",
  "data",
  "api-tokens",
] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]

export interface SettingsSectionMeta {
  readonly id: SettingsSection
  readonly label: string
  readonly title: string
}

const SETTINGS_SECTION_META: Record<SettingsSection, SettingsSectionMeta> = {
  general: { id: "general", label: "General", title: "General" },
  accounts: { id: "accounts", label: "Accounts", title: "Accounts" },
  categories: {
    id: "categories",
    label: "Categories & assets",
    title: "Categories & assets",
  },
  connections: {
    id: "connections",
    label: "Connections",
    title: "Connections",
  },
  myra: { id: "myra", label: "Myra", title: "Myra" },
  data: { id: "data", label: "Data", title: "Data" },
  "api-tokens": { id: "api-tokens", label: "API tokens", title: "API tokens" },
}

export const SETTINGS_SECTION_LIST: readonly SettingsSectionMeta[] =
  SETTINGS_SECTIONS.map((section) => SETTINGS_SECTION_META[section])
