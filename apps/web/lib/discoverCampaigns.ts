import type { Locale } from "../i18n/routing";
import { fetchCampaign, fetchCampaigns } from "./campaignApi";
import { noFilters } from "./campaigns";
import { featuredId } from "./featuredCampaign";
import { withLabels } from "./publicCampaign";

/**
 * The campaign list of Discover and its featured campaign (Chapter 02). After both API answers, one time gives the
 * labels of both, so a card and the featured campaign of the same campaign show the same labels (B-73).
 */
export async function discoverCampaigns(locale: Locale) {
  const list = await fetchCampaigns(noFilters, locale);
  const featured = await fetchCampaign(featuredId(list));
  const now = Date.now();
  return {
    list: list && list.map((view) => withLabels(view, now)),
    featured: typeof featured === "object" && featured !== null ? withLabels(featured, now) : featured,
  };
}
