import type { Locale } from "../i18n/routing";
import { keepCopy } from "./draftCopy";
import type { DraftParts } from "./draftParts";
import { leaveTab } from "./leaveTab";
import type { OwnResult } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts, type EditorCampaign } from "./ownCampaignMap";

/**
 * Makes the campaign in the API (B-22) from a draft that a shelter made in the tab while it waited for review. The API
 * gets the facts and the edited text (parts) in one transaction. Only then the draft leaves the tab. On an error, the tab
 * keeps the draft, and a retry gives the same campaign (key).
 */
export async function moveTabDraft(draft: EditorCampaign, parts: DraftParts | undefined, shelterId: string, locale: Locale): Promise<OwnResult> {
  const facts = ownFacts({ ...draft, photo: "" });
  const created = await createOwnCampaign(shelterId, { key: draft.id, locale, facts, parts });
  if ("error" in created) return created;
  if (!leaveTab(draft, shelterId, created.campaign.id)) return { error: "unavailable" };
  keepCopy(draft.id, null);
  return created;
}

/** Gives the page the address of the draft, when the editor stays on the page after the first save. A reload opens it. */
export function showDraftAddress(id: string) {
  const path = location.pathname.replace(/\/shelters\/.*$/, `/shelters/drafts/${encodeURIComponent(id)}`);
  if (path !== location.pathname) history.replaceState(null, "", path + location.search);
}
