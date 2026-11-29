import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress"

import type { OwnProps } from "../own-props"

export function LoadingState({
  label = "Loading",
  ...props
}: OwnProps<"div", "children"> & {
  label?: string
}) {
  return (
    <div {...props} data-slot="loading-state" role="status" aria-busy>
      <Progress value={null} aria-label={label}>
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
    </div>
  )
}
