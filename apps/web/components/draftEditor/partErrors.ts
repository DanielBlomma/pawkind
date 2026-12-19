import type { useTranslations } from "next-intl";

import { checkParts, draftTextMax, type DraftParts } from "../../lib/draftParts";
import type { Errors } from "../newCampaign/types";

/** Saves the parts before the preview (B-22). False keeps the edit view. */
export type SaveParts = (parts: DraftParts) => Promise<boolean>;

type Translate = ReturnType<typeof useTranslations<"DraftEditor">>;

/** The texts of the errors of the parts for the error summary, in the sequence of the parts. Empty means valid. */
export function partErrors(parts: DraftParts, t: Translate): Errors {
  const found: Errors = {};
  for (const [name, error] of Object.entries(checkParts(parts))) {
    found[name] = t(`errors.${error}.${name as keyof DraftParts}`, { max: draftTextMax });
  }
  return found;
}
