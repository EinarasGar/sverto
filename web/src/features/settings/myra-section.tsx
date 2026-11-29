import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@ui-sdk/react/meter"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"

import { useUserId } from "@/auth"
import { formatCount } from "@/lib/format"
import { PageHeader, Stack } from "@/components/primitives"
import {
  AI_FEATURES_SETTING_CONSEQUENCE,
  AI_FEATURES_TITLE,
  useAiFeaturesEnabled,
  useAiFeaturesGate,
  useSetAiFeatures,
} from "@/features/ai-features"

import type { UsageMetricView } from "./api"
import { useAiUsageSuspense } from "./api"
import { resetLabel } from "./presentation"
import { SettingsBoundary } from "./settings-boundary"
import { SettingsGroup } from "./settings-group"

function MetricMeter({
  metric,
  label,
}: {
  metric: UsageMetricView
  label: string
}) {
  if (metric.ratio === null) {
    return (
      <div data-slot="meter">
        <span data-slot="meter-label">{label}</span>
        <span data-slot="meter-value">{formatCount(metric.used)}</span>
      </div>
    )
  }
  return (
    <Meter
      value={metric.used}
      max={metric.limit}
      format={() =>
        `${formatCount(metric.used)} of ${formatCount(metric.limit)}`
      }
    >
      <MeterLabel>{label}</MeterLabel>
      <MeterValue />
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  )
}

function UsageWindows() {
  const usage = useAiUsageSuspense(useUserId())
  return (
    <ul data-slot="usage-windows">
      {usage.windows.map((window) => (
        <li key={window.id} aria-label={window.label}>
          <p data-slot="usage-window-title">
            {window.label}
            <span data-slot="usage-window-note">
              {resetLabel(window.resetAt)}
            </span>
          </p>
          <div data-slot="usage-meters">
            <MetricMeter metric={window.input} label="Input tokens" />
            <MetricMeter metric={window.output} label="Output tokens" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function AiFeaturesSection() {
  const userId = useUserId()
  const enabled = useAiFeaturesEnabled()
  const withdraw = useSetAiFeatures(userId)
  const { runWithAiConsent, dialog } = useAiFeaturesGate(userId)

  return (
    <>
      <SettingsGroup title="Privacy">
        <div data-slot="settings-card">
          <ul data-slot="item-rows">
            <li>
              <div data-slot="item">
                <div data-slot="item-content">
                  <div data-slot="item-title">{AI_FEATURES_TITLE}</div>
                  <p data-slot="item-description">
                    {AI_FEATURES_SETTING_CONSEQUENCE}
                  </p>
                </div>
                <div data-slot="item-actions">
                  <Switch
                    aria-label={AI_FEATURES_TITLE}
                    checked={enabled && !withdraw.isPending}
                    disabled={withdraw.isPending}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        runWithAiConsent(() => undefined)
                        return
                      }
                      withdraw.mutate(false)
                    }}
                  >
                    <SwitchThumb />
                  </Switch>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </SettingsGroup>
      {dialog}
    </>
  )
}

export function MyraSection() {
  const enabled = useAiFeaturesEnabled()

  return (
    <Stack gap={8}>
      <PageHeader title="Myra" />
      <AiFeaturesSection />
      {enabled ? (
        <SettingsGroup
          title="Usage"
          note="Tokens Myra has used against your limits"
        >
          <div data-slot="settings-card" data-padded>
            <SettingsBoundary
              loading="Loading usage"
              failed="Myra usage could not be loaded"
            >
              <UsageWindows />
            </SettingsBoundary>
          </div>
        </SettingsGroup>
      ) : null}
    </Stack>
  )
}
