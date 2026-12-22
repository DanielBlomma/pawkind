import type { Locale } from "../i18n/routing";
import { fetchCampaigns } from "./campaignApi";
import { noFilters } from "./campaigns";
import { withLabels } from "./publicCampaign";

/** The campaign list of Discover. After the API answer, one time gives the labels of each campaign (B-73). */
export async function discoverCampaigns(locale: Locale) {
  const list = await fetchCampaigns(noFilters, locale);
  const now = Date.now();
  return list && list.map((view) => withLabels(view, now));
}
