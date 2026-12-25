import { useTranslations } from "next-intl";

import { checkParts, draftTextMax, type DraftParts } from "../../lib/draftParts";
import type { Errors } from "../newCampaign/types";

/**
 * Shows the errors of the parts in the error summary, in the sequence of the parts. True when each part is valid, so the
 * shelter can save or send the text.
 */
export function useCheckParts(showErrors: (errors: Errors) => void) {
  const t = useTranslations("DraftEditor");
  return (parts: DraftParts) => {
    const found: Errors = {};
    for (const [name, error] of Object.entries(checkParts(parts))) {
      found[name] = t(`errors.${error}.${name as keyof DraftParts}`, { max: draftTextMax });
    }
    showErrors(found);
    return Object.keys(found).length === 0;
  };
}
