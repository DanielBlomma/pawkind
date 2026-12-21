"use client";

import { useLocale } from "next-intl";
import { useState } from "react";

import { useRouter } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { noFilters, type Cause } from "../lib/campaigns";
import type { PublicView } from "../lib/publicCampaign";
import { searchCampaigns } from "../lib/searchCampaigns";

/** A list of the API (null when the API fails) with the type of help that it is for. */
export interface SearchResult {
  cause: Cause | "";
  list: PublicView[] | null;
}

/**
 * The type of help of the Discover list, the last list of the API with its type of help, and busy while a request of
 * the list has no answer (B-96: also when the person selects All again before an older answer comes). Each change asks
 * the API again. React runs the server actions one after the other, so the last answer is for the last change. When the
 * API answers after a failure of the first read, the page reads the API again, so the hero and Chapter 01 also update.
 */
export function useCampaignSearch(initial: PublicView[] | null) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [cause, setCause] = useState<Cause | "">("");
  const [result, setResult] = useState<SearchResult>({ cause: "", list: initial });
  const [waiting, setWaiting] = useState(0);

  function show(next: SearchResult) {
    setWaiting((count) => count - 1);
    setResult(next);
    if (next.list && !initial) router.refresh();
  }

  function search(next: Cause | "") {
    setCause(next);
    setWaiting((count) => count + 1);
    searchCampaigns({ ...noFilters, cause: next }, locale).then(
      (list) => show({ cause: next, list }),
      () => show({ cause: next, list: null }),
    );
  }

  return { locale, cause, result, search, busy: waiting > 0 };
}
