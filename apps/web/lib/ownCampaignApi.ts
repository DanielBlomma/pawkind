import { apiGet } from "./apiGet";
import { ownPath, type OwnCampaign } from "./ownCampaign";
import { isOwnCampaign } from "./ownCampaignCheck";
import { ownPhotoPath } from "./ownPhoto";
import { sessionHeaders } from "./session";

/** The campaigns of the own shelter in the API, newest first, or null when the API does not answer or gives bad data. */
export async function fetchOwnCampaigns(shelterId: string): Promise<OwnCampaign[] | null> {
  const list = await apiGet<unknown>(ownPath(shelterId), await sessionHeaders());
  return Array.isArray(list) && list.every(isOwnCampaign) ? list : null;
}

/** One campaign of the own shelter, "not-found", or null when the API does not answer or gives bad data. */
export async function fetchOwnCampaign(shelterId: string, id: string): Promise<OwnCampaign | "not-found" | null> {
  const found = await apiGet<unknown>(ownPath(shelterId, id), await sessionHeaders());
  return found === "not-found" || isOwnCampaign(found) ? found : null;
}

/** The address of the first photo of a campaign of the own shelter (B-23), or "none". null: the API does not answer. */
export async function fetchOwnPhoto(shelterId: string, id: string): Promise<string | "none" | null> {
  const list = await apiGet<unknown>(`${ownPath(shelterId, id)}/photos`, await sessionHeaders());
  if (!Array.isArray(list)) return null;
  const first: unknown = list[0];
  if (first === undefined) return "none";
  const photoId = typeof first === "object" && first !== null && "id" in first ? first.id : null;
  return typeof photoId === "string" ? ownPhotoPath(shelterId, id, photoId) : null;
}
