import type { AccountConnector } from "./api"
import { connectorNote } from "./presentation"

export function ConnectorStatus({
  connector,
}: {
  connector: AccountConnector
}) {
  return <span data-slot="connector-status">{connectorNote(connector)}</span>
}
