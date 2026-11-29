import { Link } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { Row, Stack } from "@/components/primitives"

export function NoauthScreen() {
  return (
    <Stack>
      <h1>Sign-in is turned off</h1>
      <p>This server runs without authentication.</p>
      <Row>
        <Button data-variant="solid" render={<Link to="/" />}>
          Open Sverto
        </Button>
      </Row>
    </Stack>
  )
}
