import { Stack } from "@/components/primitives"

const GROUPS = [0, 1, 2, 3]
const ROWS = [0, 1, 2]

// Holds the shape of the account cards while the list loads.
export function AccountListSkeleton() {
  return (
    <Stack gap={6}>
      <p role="status" data-slot="visually-hidden">
        Loading accounts
      </p>
      {GROUPS.map((group) => (
        <div key={group} data-slot="account-group" aria-hidden>
          <div data-slot="account-group-header">
            <span data-slot="skeleton" data-shape="short-line" />
          </div>
          <ul data-slot="account-rows">
            {ROWS.map((row) => (
              <li key={row}>
                <div data-slot="item" data-size="sm">
                  <span data-slot="skeleton" data-shape="media" />
                  <div data-slot="item-content">
                    <Stack gap={2}>
                      <span data-slot="skeleton" data-shape="line" />
                      <span data-slot="skeleton" data-shape="short-line" />
                    </Stack>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Stack>
  )
}
