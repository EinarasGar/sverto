import { useQuery } from "@tanstack/react-query"
import { Button } from "@ui-sdk/react/button"
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible"
import { ChevronRightIcon, PaperclipIcon } from "lucide-react"

import { CopyButton, Response } from "@/components/ai-elements"
import { fileQueryOptions } from "@/features/uploads"

import {
  layoutTurn,
  type ChatTurn,
  type FilePart,
  type ProposalPart,
  type TurnBlock,
} from "../api"
import {
  APPROVE_ALL,
  ATTACHMENT_FALLBACK,
  ATTACHMENTS_LABEL,
  COPY_ANSWER,
  MYRA_ANSWERING,
  MYRA_TITLE,
  THINKING,
  THOUGHT_PROCESS,
  YOU,
} from "../copy"
import { ProposalCard } from "./approval-card"
import { StreamErrorNote } from "./banners"
import { Spinner } from "./spinner"
import { WorkLine } from "./work-line"

export interface TurnViewProps {
  turn: ChatTurn
  userId: string
  streaming: boolean
  busy: boolean
  onRespond: (toolCallIds: readonly string[], approved: boolean) => void
  onRetry: () => void
}

function AttachmentChip({ file, userId }: { file: FilePart; userId: string }) {
  const stored = useQuery({
    ...fileQueryOptions(userId, file.fileId),
    enabled: file.name === null,
  })
  return (
    <li data-slot="myra-attachment">
      <PaperclipIcon aria-hidden="true" />
      <span>
        {file.name ?? stored.data?.original_name ?? ATTACHMENT_FALLBACK}
      </span>
    </li>
  )
}

function UserTurn({ turn, userId }: { turn: ChatTurn; userId: string }) {
  const text = turn.parts
    .map((part) => (part.kind === "text" ? part.text : ""))
    .join("")
  const files = turn.parts.filter(
    (part): part is FilePart => part.kind === "file"
  )

  return (
    <article data-slot="myra-user-turn">
      <h3 data-slot="visually-hidden">{YOU}</h3>
      {files.length === 0 ? null : (
        <ul data-slot="myra-attachments" aria-label={ATTACHMENTS_LABEL}>
          {files.map((file) => (
            <AttachmentChip key={file.fileId} file={file} userId={userId} />
          ))}
        </ul>
      )}
      {text === "" ? null : <p data-slot="myra-user-message">{text}</p>}
    </article>
  )
}

function ReasoningLine({ text, live }: { text: string; live: boolean }) {
  return (
    <Collapsible>
      <CollapsibleTrigger>
        {live ? <Spinner /> : <ChevronRightIcon aria-hidden="true" />}
        {live ? THINKING : THOUGHT_PROCESS}
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <Response streaming={live}>{text}</Response>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function BlockView({
  block,
  live,
  props,
}: {
  block: TurnBlock
  live: boolean
  props: TurnViewProps
}) {
  switch (block.kind) {
    case "reasoning":
      return <ReasoningLine text={block.text} live={live} />
    case "text":
      return <Response streaming={props.streaming}>{block.text}</Response>
    case "work":
      return <WorkLine steps={block.steps} />
    case "proposal":
      return (
        <ProposalCard
          proposal={block.proposal}
          userId={props.userId}
          busy={props.busy}
          onRespond={props.onRespond}
        />
      )
    case "error":
      return <StreamErrorNote error={block.error} onRetry={props.onRetry} />
  }
}

// A line of its own only while nothing else on screen is moving: a running tool has its
// spinner and streaming text is its own sign.
function isWaiting(blocks: readonly TurnBlock[]): boolean {
  const last = blocks[blocks.length - 1]
  if (last === undefined) return true
  if (last.kind === "text" || last.kind === "reasoning") return false
  if (last.kind === "work") {
    return !last.steps.some((step) => step.phase === "running")
  }
  return true
}

export function TurnView(props: TurnViewProps) {
  const { turn } = props
  if (turn.role === "user") {
    return <UserTurn turn={turn} userId={props.userId} />
  }

  const blocks = layoutTurn(turn.parts)
  const pending = turn.parts.filter(
    (part): part is ProposalPart =>
      part.kind === "proposal" && part.decision === "pending"
  )
  const lastPendingId = pending[pending.length - 1]?.toolCallId
  const answerText = blocks
    .flatMap((block) => (block.kind === "text" ? [block.text] : []))
    .join("\n\n")

  return (
    <article data-slot="myra-assistant-turn">
      <h3 data-slot="visually-hidden">{MYRA_TITLE}</h3>
      {blocks.map((block, index) => (
        <BlockView
          key={block.id}
          block={block}
          live={props.streaming && index === blocks.length - 1}
          props={props}
        />
      ))}
      {pending.length > 1 && lastPendingId !== undefined ? (
        <div data-slot="myra-approve-all">
          <Button
            data-variant="solid"
            disabled={props.busy}
            onClick={() => {
              props.onRespond(
                pending.map((proposal) => proposal.toolCallId),
                true
              )
            }}
          >
            {APPROVE_ALL(pending.length)}
          </Button>
        </div>
      ) : null}
      {props.streaming && isWaiting(blocks) ? (
        <p data-slot="myra-working" role="status">
          <Spinner />
          <span data-slot="visually-hidden">{MYRA_ANSWERING}</span>
        </p>
      ) : null}
      {answerText === "" || props.streaming || pending.length > 0 ? null : (
        <div data-slot="myra-turn-actions">
          <CopyButton value={answerText} label={COPY_ANSWER} iconOnly />
        </div>
      )}
    </article>
  )
}
