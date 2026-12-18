"use client";

import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { noFilters } from "../lib/campaigns";
import type { PublicView } from "../lib/publicCampaign";
import { useHydrated } from "../lib/useHydrated";
import { BrowseCard } from "./BrowseCard";
import { BrowseFilters } from "./BrowseFilters";
import { useCampaignSearch } from "./useCampaignSearch";

/** Screen 1: browse, search and filter the published campaigns of the API. */
export function BrowsePage({ initial }: { initial: PublicView[] | null }) {
  const t = useTranslations("Browse");
  const { locale, filters, filtered, results, search } = useCampaignSearch(initial);
  const searchRef = useRef<HTMLInputElement>(null);
  const hydrated = useHydrated();

  function clear() {
    search(noFilters);
    // The button goes away, so the focus goes to the search field.
    searchRef.current?.focus();
  }

  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <BrowseFilters filters={filters} searchRef={searchRef} onChange={(name, value) => search({ ...filters, [name]: value })} />
      {/* The live region is always on the page with the count or the error, so a screen reader reads each change. */}
      <p role="status" className="browse-count">
        {results ? t("results", { count: results.length }) : t("loadError")}
      </p>
      {results === null && (
        <Button variant="secondary" onClick={() => search(filters)}>
          {t("tryAgain")}
        </Button>
      )}
      {results?.length === 0 && <p>{t("noResults")}</p>}
      {filtered && (
        <Button variant="secondary" onClick={clear}>
          {t("clear")}
        </Button>
      )}
      {/* The e2e tests wait for data-hydrated. */}
      <ul className="browse-list" data-hydrated={hydrated}>
        {results?.map((view) => <BrowseCard key={view.campaign.id} view={view} locale={locale} />)}
      </ul>
    </>
  );
}
