"use client";

import { useLocale } from "next-intl";
import { useState } from "react";

import type { Locale } from "../i18n/routing";
import { filterCampaigns, noFilters, type CampaignFilters } from "../lib/campaigns";
import type { PublicView } from "../lib/publicCampaign";
import { searchCampaigns } from "../lib/searchCampaigns";

// A longer search text does not fit in the URL of the API or in the body of a server action (B-20 long-search bug).
const maxApiQuery = 1000;

/**
 * The search and the filters of the browse page, and the list of the API (null when the API fails). Each change asks
 * the API again. React runs the server actions one after the other, so the last answer is for the last change.
 */
export function useCampaignSearch(initial: PublicView[] | null) {
  const locale = useLocale() as Locale;
  const [filters, setFilters] = useState<CampaignFilters>(noFilters);
  const [results, setResults] = useState(initial);

  function search(next: CampaignFilters) {
    setFilters(next);
    // A long text: the API gives the campaigns of the filters, and the browser applies the same search rule (#2435).
    const long = next.query.length > maxApiQuery;
    searchCampaigns(long ? { ...next, query: "" } : next, locale).then(
      (list) => setResults(long && list ? filterCampaigns(list, next, locale) : list),
      () => setResults(null),
    );
  }

  const filtered = filters.query.trim() !== "" || filters.species !== "" || filters.location !== "" || filters.cause !== "";
  return { locale, filters, filtered, results, search };
}
