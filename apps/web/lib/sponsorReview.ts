import { cache } from "react";

import type { Locale } from "../i18n/routing";
import { fetchCampaigns } from "./campaignApi";
import { campaignViews, findCampaignView, noFilters } from "./campaigns";
import type { PublicView } from "./publicCampaign";
import { openCampaigns } from "./sponsorOpportunities";
import { parseCampaignIds } from "./sponsorshipChoice";

/**
 * The open campaigns of the choice in the review URL, in the sequence of the parts, or null when the page shows its
 * load error. The list is the same as on the discovery page. When the API does not answer, a choice of only demo
 * campaigns keeps its review, as the donation steps do (lib/campaignStep.ts). cache() gives generateMetadata and the
 * page one request.
 */
export const fetchReviewViews = cache(async (campaigns: string | string[] | undefined, locale: string): Promise<PublicView[] | null> => {
  const ids = parseCampaignIds(typeof campaigns === "string" ? campaigns : undefined);
  const list = await fetchCampaigns(noFilters, locale as Locale);
  if (!list && !ids.every(findCampaignView)) return null;
  const open = new Map(openCampaigns(list ?? campaignViews).map((view) => [view.campaign.id, view]));
  return ids.flatMap((id) => open.get(id) ?? []);
});
