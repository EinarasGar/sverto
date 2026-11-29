import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog"

import type { NormalizedError } from "@/lib/errors"

import {
  AI_FEATURES_FOOTER,
  AI_FEATURES_INTRO,
  AI_FEATURES_PROMPT_TITLE,
  NOT_NOW,
  TURN_ON,
} from "./copy"
import { AiFeaturesSharedData, PrivacyPolicyLink } from "./disclosure"

export function AiFeaturesDialog({
  open,
  error,
  onTurnOn,
  onTurnedOn,
  onDecline,
}: {
  open: boolean
  error: NormalizedError | null
  onTurnOn: () => Promise<unknown>
  onTurnedOn: () => void
  onDecline: () => void
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next, details) => {
        if (next) return
        if (details.reason === "action") onTurnedOn()
        else onDecline()
      }}
    >
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogTitle>{AI_FEATURES_PROMPT_TITLE}</AlertDialogTitle>
        <AlertDialogDescription>{AI_FEATURES_INTRO}</AlertDialogDescription>
        <AiFeaturesSharedData />
        <p>
          {AI_FEATURES_FOOTER} <PrivacyPolicyLink />
        </p>
        {error === null ? null : <p role="alert">{error.message}</p>}
        <div data-slot="confirm-dialog-actions">
          <AlertDialogClose>{NOT_NOW}</AlertDialogClose>
          <AlertDialogClose
            data-variant="solid"
            value="confirm"
            action={() => onTurnOn()}
          >
            {TURN_ON}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
