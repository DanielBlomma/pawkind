import { cache } from "react";

import type { Locale } from "../i18n/routing";
import type { CampaignFilters } from "./campaignFilter";
import { toView, type ApiCampaign, type CardCampaign, type DetailCampaign } from "./publicCampaign";

/** The public campaign endpoints of services/api. The server reads the address from API_URL at run time. */

const timeoutMs = 5000;

/** The JSON of a GET, "not-found" for 404, or null when the API does not answer or gives an error. */
async function apiGet<T>(path: string): Promise<T | "not-found" | null> {
  try {
    const response = await fetch(`${process.env.API_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 404) return "not-found";
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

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
 * request, so they are not found. cache() gives generateMetadata and the page one request.
 */
export const fetchCampaign = cache(async (id: string) => {
  if (id === "." || id === "..") return "not-found";
  const item = await apiGet<ApiCampaign<DetailCampaign>>(`/campaigns/${encodeURIComponent(id)}`);
  return item === null || item === "not-found" ? item : toView(item);
});
