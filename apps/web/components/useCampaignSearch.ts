"use client";

import { useLocale } from "next-intl";
import { useState } from "react";

import type { Locale } from "../i18n/routing";
import { noFilters, type Cause } from "../lib/campaigns";
import type { PublicView } from "../lib/publicCampaign";
import { searchCampaigns } from "../lib/searchCampaigns";

/**
 * The type of help of the Discover list, and the list of the API (null when the API fails). Each change asks the API
 * again. React runs the server actions one after the other, so the last answer is for the last change.
 */
export function useCampaignSearch(initial: PublicView[] | null) {
  const locale = useLocale() as Locale;
  const [cause, setCause] = useState<Cause | "">("");
  const [results, setResults] = useState(initial);

  function search(next: Cause | "") {
    setCause(next);
    searchCampaigns({ ...noFilters, cause: next }, locale).then(setResults, () => setResults(null));
  }

  return { locale, cause, results, search };
}
