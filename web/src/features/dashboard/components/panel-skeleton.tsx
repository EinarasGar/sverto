import { Section, Stack } from "@/components/primitives"

const LINES = ["line", "short-line", "line", "short-line"] as const

// Holds a panel's card, under its real title, while its figures load.
export function PanelSkeleton({
  title,
  lines = LINES.length,
}: {
  title: string
  lines?: number
}) {
  return (
    <Section title={title}>
      <p role="status" data-slot="visually-hidden">
        Loading {title.toLowerCase()}
      </p>
      <Stack gap={3} aria-hidden>
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            data-slot="skeleton"
            data-shape={LINES[index % LINES.length]}
          />
        ))}
      </Stack>
    </Section>
  )
}
