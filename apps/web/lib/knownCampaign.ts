import { routing } from "../i18n/routing";
import { readCampaign } from "./campaignApi";
import { pathState, type PathState } from "./pathState";

// The campaign id of a path such as /ms/campaigns/{id} or /ms/campaigns/{id}/donate.
const campaignPath = new RegExp(`^/(?:${routing.locales.join("|")})/campaigns/([^/]+)(?:/.*)?$`);

/**
 * "not-found" when the path is a campaign path with an id that the API does not give as public: the campaign page and
 * its steps (donate, sponsor, update). When the API fails, the page decides: a load error, or the fixture of a demo
 * campaign (lib/campaignStep.ts). A bad encoding is an unknown id. All other paths are known.
 */
export async function campaignPathState(pathname: string): Promise<PathState> {
  const [, encodedId] = campaignPath.exec(pathname) ?? [];
  if (encodedId === undefined) return "known";
  let id: string;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return "not-found";
  }
  return pathState(await readCampaign(id));
}
