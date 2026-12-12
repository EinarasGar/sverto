import { AccountsSection } from "./accounts-section"
import { ApiTokensSection } from "./api-tokens-section"
import { CategoriesSection } from "./categories-section"
import { ConnectionDetail } from "./connection-detail"
import { ConnectionsSection } from "./connections-section"
import { DataSection } from "./data-section"
import { GeneralSection } from "./general-section"
import { MyraSection } from "./myra-section"
import type { SettingsSection } from "./nav"
import { SettingsSectionRail } from "./section-rail"

function SectionBody({ section }: { section: SettingsSection }) {
  switch (section) {
    case "general":
      return <GeneralSection />
    case "accounts":
      return <AccountsSection />
    case "categories":
      return <CategoriesSection />
    case "connections":
      return <ConnectionsSection />
    case "myra":
      return <MyraSection />
    case "data":
      return <DataSection />
    case "api-tokens":
      return <ApiTokensSection />
  }
}

export function SettingsScreen({
  section,
  connectionId,
}: {
  section: SettingsSection
  connectionId?: string | undefined
}) {
  return (
    <div data-slot="settings-screen">
      <SettingsSectionRail section={section} />
      <div data-slot="settings-content">
        {section === "connections" && connectionId !== undefined ? (
          <ConnectionDetail key={connectionId} connectionId={connectionId} />
        ) : (
          <SectionBody section={section} />
        )}
      </div>
    </div>
  )
}
