import type { Locale } from "../../i18n/routing";
import { checkParts, trimParts, type DraftParts } from "../draftParts";
import type { KeptCampaign } from "../saveNewCampaign";
import { keepDemoCampaign } from "./keepDemoCampaign";

/**
 * Keeps a demo campaign with the text of the shelter, or with no parts while the text is the template. The first saved
 * text gives the language (page).
 */
export const saveDemoCampaign = (draft: KeptCampaign, parts: DraftParts | undefined, page: Locale) =>
  keepDemoCampaign(draft, page, (found) => (parts ? { ...found, parts: trimParts(parts), locale: found.locale ?? page } : found));

/** Sends a new, a Draft or a Rejected campaign with its text to the demo moderator: Waiting for review. */
export const sendDemoCampaign = (draft: KeptCampaign, parts: DraftParts, page: Locale) =>
  keepDemoCampaign(draft, page, (found) => {
    if (Object.keys(checkParts(parts)).length > 0) throw new Error("The draft has a part that is not valid");
    const review = { status: "waiting" as const, locale: found.locale ?? page, reason: undefined, reasonLocale: undefined };
    return { ...found, ...review, parts: trimParts(parts) };
  });
