import type { Locale } from "../../i18n/routing";
import { checkParts, trimParts, type DraftParts } from "../draftParts";
import type { KeptCampaign } from "../saveNewCampaign";
import { keepDemoCampaign } from "./keepDemoCampaign";

/**
 * Keeps a demo campaign with the text of the shelter. parts is undefined while the text is only the template. locale: the
 * language of the text, and of the facts of a new campaign. old: true when step 2 accepted newer facts after this save
 * started. Then the save changes nothing and rejects.
 */
export const saveDemoCampaign = (draft: KeptCampaign, parts: DraftParts | undefined, locale: Locale, old = () => false) =>
  keepDemoCampaign(draft, locale, (found) => {
    if (old()) throw new Error("Step 2 has newer facts");
    return { ...found, parts: parts && trimParts(parts), locale: parts && locale };
  });

/** Sends a new, a Draft or a Rejected campaign with its text to the demo moderator: Waiting for review. */
export const sendDemoCampaign = (draft: KeptCampaign, parts: DraftParts, locale: Locale) =>
  keepDemoCampaign(draft, locale, (found) => {
    if (Object.keys(checkParts(parts)).length > 0) throw new Error("The draft has a part that is not valid");
    return { ...found, status: "waiting", parts: trimParts(parts), locale, reason: undefined, reasonLocale: undefined };
  });
