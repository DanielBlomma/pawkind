import type { Locale } from "../i18n/routing";
import type { DraftParts } from "./draftParts";
import { ownDraftsKey, parseNewCampaigns } from "./newCampaignStore";
import type { OwnResult } from "./ownCampaign";
import { createOwnCampaign } from "./ownCampaignActions";
import { ownFacts, type EditorCampaign } from "./ownCampaignMap";

/** Removes the draft from the tab. */
function removeFromTab(id: string, key: string) {
  try {
    const list = parseNewCampaigns(sessionStorage.getItem(key)).filter((campaign) => campaign.id !== id);
    sessionStorage.setItem(key, JSON.stringify(list));
  } catch {
    // The browser blocks the storage: the tab keeps the draft, and the API has it too. The page uses the API draft.
    return;
  }
}

/**
 * Makes the campaign in the API (B-22) from a new campaign, or from a draft that a shelter made in the tab while it waited
 * for review. The API gets the facts and the edited text (parts) in one transaction. Only then the draft leaves the tab,
 * and the address of the page is the address of the API draft, so a reload opens it. On an error, the tab keeps the draft.
 */
export async function moveTabDraft(draft: EditorCampaign, parts: DraftParts | undefined, shelterId: string, locale: Locale): Promise<OwnResult> {
  const created = await createOwnCampaign(shelterId, locale, ownFacts({ ...draft, photo: "" }), parts, draft.photoSha256);
  if ("error" in created) return created;
  if (draft.id) removeFromTab(draft.id, ownDraftsKey(shelterId));
  const path = location.pathname.replace(/\/shelters\/.*$/, `/shelters/drafts/${encodeURIComponent(created.campaign.id)}`);
  history.replaceState(null, "", path + location.search);
  return created;
}
