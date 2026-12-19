import { apiGet } from "./apiGet";
import { ownPath, type OwnCampaign } from "./ownCampaign";
import { sessionHeaders } from "./session";

/** The campaigns of the own shelter in the API, newest first, or null when the API does not answer. */
export async function fetchOwnCampaigns(shelterId: string): Promise<OwnCampaign[] | null> {
  const list = await apiGet<OwnCampaign[]>(ownPath(shelterId), await sessionHeaders());
  return Array.isArray(list) ? list : null;
}

/** One campaign of the own shelter, "not-found", or null when the API does not answer. */
export async function fetchOwnCampaign(shelterId: string, id: string) {
  return apiGet<OwnCampaign>(ownPath(shelterId, id), await sessionHeaders());
}
