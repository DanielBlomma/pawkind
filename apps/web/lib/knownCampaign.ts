import { routing } from "../i18n/routing";
import { fetchCampaign } from "./campaignApi";
import { findCampaignView } from "./campaigns";

// The campaign id and the sub path of a path such as /ms/campaigns/{id} or /ms/campaigns/{id}/donate.
const campaignPath = new RegExp(`^/(?:${routing.locales.join("|")})/campaigns/([^/]+)(/.*)?$`);

/**
 * False when the path is a campaign path with an unknown id. The campaign page asks the API (plan-b20). The donation,
 * sponsor and update steps still use the fixture. When the API fails, the id counts as known, so the campaign page
 * shows its load error. A bad encoding is an unknown id.
 */
export async function isKnownCampaignPath(pathname: string) {
  const [, encodedId, subPath] = campaignPath.exec(pathname) ?? [];
  if (encodedId === undefined) return true;
  let id: string;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return false;
  }
  if (subPath !== undefined) return findCampaignView(id) !== undefined;
  return (await fetchCampaign(id)) !== "not-found";
}
