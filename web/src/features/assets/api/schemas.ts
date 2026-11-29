import { z } from "zod"

import { boundedName } from "@/lib/validation"

import type { AddAssetRequest } from "@/api"

export const ASSET_TICKER_MAX_LENGTH = 20
export const ASSET_NAME_MAX_LENGTH = 200

function requiredName(missing: string, max: number) {
  return z.string().trim().min(1, missing).pipe(boundedName(max))
}

export const customAssetFormSchema = z.object({
  ticker: requiredName("Enter a ticker.", ASSET_TICKER_MAX_LENGTH),
  name: requiredName("Enter a name.", ASSET_NAME_MAX_LENGTH),
  asset_type: z.int().positive("Choose an asset type."),
  base_asset_id: z.int().positive("Choose a currency."),
}) satisfies z.ZodType<AddAssetRequest>
