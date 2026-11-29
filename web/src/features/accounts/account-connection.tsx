import { Link } from "@tanstack/react-router"

import type { AccountConnector } from "./api"
import { connectorNote } from "./presentation"

function sentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`
}

function connectionWords(connector: AccountConnector): string {
  const note = connectorNote(connector)
  const words = sentence(`${note.charAt(0).toLowerCase()}${note.slice(1)}`)
  const error = connector.lastSyncError?.trim() ?? ""
  const failed = connector.status === "error" || connector.lastSyncFailed
  return failed && error !== "" ? `${words} ${sentence(error)}` : words
}

export function AccountConnection({
  connector,
}: {
  connector: AccountConnector
}) {
  return (
    <p data-slot="account-connection">
      Bank connection: {connectionWords(connector)}{" "}
      {connector.writesPostDirectly
        ? "Synced transactions post directly."
        : "Synced transactions wait for review."}{" "}
      <Link
        to="/settings"
        search={{ section: "connections", connection: connector.connectionId }}
      >
        View connection
      </Link>
    </p>
  )
}
