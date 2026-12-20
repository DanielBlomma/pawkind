"use client";

import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { PublicView } from "../lib/publicCampaign";
import { CampaignGrid } from "./CampaignGrid";
import { CauseChips } from "./CauseChips";
import { useCampaignSearch, type SearchResult } from "./useCampaignSearch";

/** The count of a list for its type of help, so the live region changes also when two counts are the same. */
function useCountText({ cause, list }: SearchResult) {
  const t = useTranslations();
  if (!list) return t("Browse.loadError");
  if (!cause) return t("Browse.results", { count: list.length });
  return t("Browse.resultsFor", { count: list.length, cause: t(`Causes.${cause}`) });
}

/**
 * Chapter 02 of Discover: the heading with the type-of-help chips, and the published campaigns of the API. The count
 * is in a live region. It is visually hidden next to the cards, as in the artifact, and visible with an error or with
 * no result.
 */
export function BrowsePage({ initial, heading }: { initial: PublicView[] | null; heading?: ReactNode }) {
  const t = useTranslations("Browse");
  const { locale, cause, result, search } = useCampaignSearch(initial);
  const { list } = result;
  const count = useCountText(result);
  return (
    <>
      <div className="list-head">
        {heading}
        <CauseChips cause={cause} onChange={search} />
      </div>
      {/* The live region is always on the page with the count or the error, so a screen reader reads each change. */}
      <p role="status" className={list?.length ? "browse-count pk-visually-hidden" : "browse-count"}>
        {count}
      </p>
      {list === null && (
        <Button variant="secondary" onClick={() => search(cause)}>
          {t("tryAgain")}
        </Button>
      )}
      {list?.length === 0 && <p className="list-empty">{t("noResults")}</p>}
      <CampaignGrid list={list ?? []} locale={locale} />
    </>
  );
}
