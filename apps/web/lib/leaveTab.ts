import { ownDraftsKey, parseNewCampaigns, readStoredNewCampaigns } from "./newCampaignStore";
import type { EditorCampaign } from "./ownCampaignMap";
import { keepPhoto } from "./pendingDraft";

/**
 * The photo waits for the upload (useOwnPhoto), and the draft leaves the tab. The tab can have space for only one copy, so
 * the draft goes first and comes back when the tab cannot keep the photo. False: the tab still has the draft.
 */
export function leaveTab({ id, photo, photoSha256 }: EditorCampaign, shelterId: string, made: string): boolean {
  const key = ownDraftsKey(shelterId);
  const before = readStoredNewCampaigns(key);
  try {
    sessionStorage.setItem(key, JSON.stringify(parseNewCampaigns(before).filter((campaign) => campaign.id !== id)));
    if (!photo || keepPhoto(shelterId, made, { photo, photoSha256 })) return true;
    if (before) sessionStorage.setItem(key, before);
    return false;
  } catch {
    return false; // The browser blocks the storage: the tab keeps the draft.
  }
}
