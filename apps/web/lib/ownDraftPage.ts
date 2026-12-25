import { fetchOwnCampaign, fetchOwnPhoto } from "./ownCampaignApi";

/**
 * The campaign and its first photo for the draft page. found is null when the API gives no answer about one of them:
 * without it, the editor would ask for a photo that the API can have (B-180).
 */
export async function fetchDraftPage(shelterId: string, id: string) {
  const [found, photo] = await Promise.all([fetchOwnCampaign(shelterId, id), fetchOwnPhoto(shelterId, id)]);
  if (found !== "not-found" && !photo) return { found: null };
  return { found, photo: photo === "none" ? null : photo };
}
