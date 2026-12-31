import { cache } from "react";

import type { Locale } from "../i18n/routing";
import type { CampaignFilters } from "./campaignFilter";
import { apiDown } from "./apiDown";
import { apiGet } from "./apiGet";
import { toView, type ApiCampaign } from "./apiCampaignView";
import type { CardCampaign, DetailCampaign } from "./publicCampaign";

/** The public campaign endpoints of services/api. */

/** The published campaigns that agree with the search and the filters, or null when the API fails. */
export async function fetchCampaigns(filters: CampaignFilters, locale: Locale) {
  const params = new URLSearchParams({ locale });
  const values = { q: filters.query, species: filters.species, location: filters.location, cause: filters.cause };
  for (const [name, value] of Object.entries(values)) if (value) params.set(name, String(value));
  const list = await apiGet<ApiCampaign<CardCampaign>[]>(`/campaigns?${params}`);
  return Array.isArray(list) ? list.map(toView) : null;
}

/**
 * One published campaign, "not-found", or null when the API fails. The ids "." and ".." would change the path of the
 * request, so they are not found. The proxy and the route handlers use it.
 */
export async function readCampaign(id: string) {
  if (id === "." || id === "..") return "not-found";
  const item = await apiGet<ApiCampaign<DetailCampaign>>(`/campaigns/${encodeURIComponent(id)}`);
  return item === null || item === "not-found" ? item : toView(item);
}

/** The campaign for a page. cache() gives generateMetadata and the page one request. None after the proxy got no data. */
export const fetchCampaign = cache(async (id: string) => ((await apiDown()) ? null : readCampaign(id)));
