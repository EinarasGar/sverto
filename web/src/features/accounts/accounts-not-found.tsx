import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { PageHeader, Row, Stack } from "@/components/primitives"

export function AccountsNotFound({ thing }: { thing: "Account" | "Property" }) {
  return (
    <Stack gap={4}>
      <PageHeader title={`${thing} not found`} />
      <Row>
        <Button render={<Link to="/accounts" />}>Back to accounts</Button>
      </Row>
    </Stack>
  )
}
