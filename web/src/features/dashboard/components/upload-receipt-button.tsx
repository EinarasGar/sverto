import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@ui-sdk/react/button"

import { useUserId } from "@/auth"
import { useAiFeaturesGate } from "@/features/ai-features"
import { ReceiptUploadDialog, SNAP_A_RECEIPT } from "@/features/uploads"

export function UploadReceiptButton() {
  const userId = useUserId()
  const navigate = useNavigate()
  const [uploading, setUploading] = useState(false)
  const { runWithAiConsent, dialog: aiFeaturesDialog } =
    useAiFeaturesGate(userId)

  return (
    <>
      <Button
        onClick={() => {
          runWithAiConsent(() => {
            setUploading(true)
          })
        }}
      >
        {SNAP_A_RECEIPT}
      </Button>
      <ReceiptUploadDialog
        userId={userId}
        open={uploading}
        onOpenChange={setUploading}
        onReviewDrafts={() => {
          setUploading(false)
          void navigate({ to: "/transactions" })
        }}
      />
      {aiFeaturesDialog}
    </>
  )
}
