import type { Locale } from "../i18n/routing";
import { fetchCampaign, fetchCampaigns } from "./campaignApi";
import { noFilters } from "./campaigns";
import { featuredId } from "./featuredCampaign";

/**
 * The campaign list of Discover and its featured campaign (Chapter 02). Both get their labels from one time, so a card
 * and the featured campaign of the same campaign show the same labels (B-73).
 */
export async function discoverCampaigns(locale: Locale) {
  const now = Date.now();
  const list = await fetchCampaigns(noFilters, locale, now);
  const featured = await fetchCampaign(featuredId(list), now);
  return { list, featured };
}
