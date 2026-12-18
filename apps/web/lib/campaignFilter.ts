import type { Locale } from "../i18n/routing";
import type { Cause, Location, Species } from "./demoTypes";
import type { PublicView } from "./publicCampaign";

/** The search text and the filters of the browse page. An empty string means "all". */
export interface CampaignFilters {
  query: string;
  species: Species | "";
  location: Location | "";
  cause: Cause | "";
}

export const noFilters: CampaignFilters = { query: "", species: "", location: "", cause: "" };

/** Lower case and without accents, so "cafe" finds "Café". */
const normalize = (text: string, locale: Locale) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale);

/**
 * The campaigns that agree with the search and all filters, in the fixture sequence.
 * The search looks in the campaign name, the purpose, the animal name and the shelter name.
 */
export function filterCampaigns<V extends PublicView>(views: V[], filters: CampaignFilters, locale: Locale): V[] {
  const query = normalize(filters.query.trim(), locale);
  return views.filter(({ campaign, animal, shelter }) => {
    if (filters.species && animal.species !== filters.species) return false;
    if (filters.location && shelter.location !== filters.location) return false;
    if (filters.cause && campaign.cause !== filters.cause) return false;
    if (!query) return true;
    const text = [campaign.name[locale], campaign.purpose[locale], animal.name, shelter.name].join(" ");
    return normalize(text, locale).includes(query);
  });
}
