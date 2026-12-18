"use server";

import type { Locale } from "../i18n/routing";
import type { CampaignFilters } from "./campaignFilter";
import { fetchCampaigns } from "./campaignApi";

/** The browse page calls this server action on each change of the search or a filter. The API checks the values. */
export async function searchCampaigns(filters: CampaignFilters, locale: Locale) {
  return fetchCampaigns(filters, locale);
}
