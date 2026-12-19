import type { Locale } from "../i18n/routing";
import { draftPartNames, type DraftParts } from "./draftParts";
import { parseNewCampaigns } from "./newCampaignStore";
import type { OwnResult } from "./ownCampaign";
import { createOwnCampaign, saveOwnRevision } from "./ownCampaignActions";
import { ownFacts, type EditorCampaign } from "./ownCampaignMap";

export const sameParts = (a: DraftParts, b: DraftParts) => draftPartNames.every((name) => a[name] === b[name]);

/** Removes the draft from the tab. A blocked storage keeps it; the API has the campaign already. */
function removeFromTab(id: string, key: string) {
  try {
    const list = parseNewCampaigns(sessionStorage.getItem(key)).filter((campaign) => campaign.id !== id);
    sessionStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

/**
 * Moves a draft that a shelter made in the tab while it waited for review to the API, after the approval (B-22): a new
 * campaign from its facts, then the edited text as a new revision when it is not the template. The draft leaves the
 * tab, and the address of the page is the address of the API draft. On an error before the create, the tab keeps it.
 */
export async function moveTabDraft(draft: EditorCampaign, parts: DraftParts, shelterId: string, locale: Locale, key: string): Promise<OwnResult> {
  const created = await createOwnCampaign(shelterId, locale, ownFacts({ ...draft, photo: "" }));
  if ("error" in created) return created;
  const { id, revision } = created.campaign;
  removeFromTab(draft.id, key);
  history.replaceState(null, "", location.pathname.replace(draft.id, encodeURIComponent(id)) + location.search);
  if (sameParts(parts, revision.parts)) return created;
  const saved = await saveOwnRevision(shelterId, id, parts);
  return "error" in saved ? { error: saved.error, campaign: created.campaign } : saved;
}
