import { routing } from "../i18n/routing";
import { fetchCampaign } from "./campaignApi";

// The campaign id of a path such as /ms/campaigns/{id} or /ms/campaigns/{id}/donate.
const campaignPath = new RegExp(`^/(?:${routing.locales.join("|")})/campaigns/([^/]+)(?:/.*)?$`);

/**
 * False when the path is a campaign path with an id that the API does not give as public: the campaign page and its
 * steps (donate, sponsor, update). When the API fails, the id counts as known, so the page decides: a load error, or the
 * fixture of a demo campaign (lib/campaignStep.ts). A bad encoding is an unknown id.
 */
export async function isKnownCampaignPath(pathname: string) {
  const [, encodedId] = campaignPath.exec(pathname) ?? [];
  if (encodedId === undefined) return true;
  let id: string;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return false;
  }
  return (await fetchCampaign(id)) !== "not-found";
}
