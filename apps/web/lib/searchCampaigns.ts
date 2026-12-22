"use server";

import type { Locale } from "../i18n/routing";
import type { CampaignFilters } from "./campaignFilter";
import { fetchCampaigns } from "./campaignApi";
import { withLabels } from "./publicCampaign";

/**
 * The browse page calls this server action on each change of the search or a filter. The API checks the values. The
 * labels come from one time after the API answer, the same for each campaign (B-73).
 */
export async function searchCampaigns(filters: CampaignFilters, locale: Locale) {
  const list = await fetchCampaigns(filters, locale);
  const now = Date.now();
  return list && list.map((view) => withLabels(view, now));
}
