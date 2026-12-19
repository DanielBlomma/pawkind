"use client";

import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { PublicView } from "../lib/publicCampaign";
import { useHydrated } from "../lib/useHydrated";
import { BrowseCard } from "./BrowseCard";
import { CauseChips } from "./CauseChips";
import { useCampaignSearch } from "./useCampaignSearch";

/** The type-of-help chips and the list of the published campaigns of the API (Chapter 03 of Discover). */
export function BrowsePage({ initial }: { initial: PublicView[] | null }) {
  const t = useTranslations("Browse");
  const { locale, cause, results, search } = useCampaignSearch(initial);
  const hydrated = useHydrated();

  return (
    <>
      <CauseChips cause={cause} onChange={search} />
      {/* The live region is always on the page with the count or the error, so a screen reader reads each change. */}
      <p role="status" className="browse-count">
        {results ? t("results", { count: results.length }) : t("loadError")}
      </p>
      {results === null && (
        <Button variant="secondary" onClick={() => search(cause)}>
          {t("tryAgain")}
        </Button>
      )}
      {results?.length === 0 && <p>{t("noResults")}</p>}
      {/* The e2e tests wait for data-hydrated. */}
      <ul className="browse-list" data-hydrated={hydrated}>
        {results?.map((view) => <BrowseCard key={view.campaign.id} view={view} locale={locale} />)}
      </ul>
    </>
  );
}
