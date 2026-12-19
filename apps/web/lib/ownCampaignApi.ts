import { apiGet } from "./apiGet";
import { ownPath, type OwnCampaign } from "./ownCampaign";
import { isOwnCampaign } from "./ownCampaignCheck";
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
