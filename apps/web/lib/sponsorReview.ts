import { cache } from "react";

import type { Locale } from "../i18n/routing";
import { fetchCampaigns } from "./campaignApi";
import { campaignViews, findCampaignView, noFilters } from "./campaigns";
import { uuidPattern } from "./donationSteps";
import type { PublicView } from "./publicCampaign";
import { openCampaigns } from "./sponsorOpportunities";
import { parseCampaignIds } from "./sponsorshipChoice";

type Query = string | string[] | undefined;
const text = (value: Query) => (typeof value === "string" ? value : undefined);

/**
 * The campaigns of the choice in the review URL, in the sequence of the parts, or null when the page shows its load
 * error. A new choice keeps only the open campaigns, as the discovery page does. A key is from an earlier Confirm: the
 * same key must send the same choice, so a campaign that reached its target stays, and a choice with a campaign that is
 * not public gives no campaigns. When the API does not answer, a choice of only demo campaigns keeps its review, as the
 * donation steps do (lib/campaignStep.ts). cache() gives generateMetadata and the page one request.
 */
export const fetchReviewViews = cache(async (campaigns: Query, key: Query, locale: string): Promise<PublicView[] | null> => {
  const ids = parseCampaignIds(text(campaigns));
  const list = await fetchCampaigns(noFilters, locale as Locale);
  if (!list && !ids.every(findCampaignView)) return null;
  const views: PublicView[] = list ?? campaignViews;
  const retry = uuidPattern.test(text(key) ?? "");
  const valid = new Map((retry ? views : openCampaigns(views)).map((view) => [view.campaign.id, view]));
  if (retry && !ids.every((id) => valid.has(id))) return [];
  return ids.flatMap((id) => valid.get(id) ?? []);
});
