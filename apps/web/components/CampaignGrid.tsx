"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import type { Locale } from "../i18n/routing";
import type { PublicView } from "../lib/publicCampaign";
import { useHydrated } from "../lib/useHydrated";
import { BrowseCard } from "./BrowseCard";

/** The artifact shows the first cards and a button for all cards. */
const firstCards = 4;

/**
 * The cards of the Discover list: the first 4 cards, then all cards after a push on "See all N campaigns". The order
 * is the order of the API, so the button never hides or ranks down a campaign. After the push, the focus goes to the
 * link of the first new card. The button is disabled while a chip waits for its list, so the cards do not change
 * under the focus.
 */
export function CampaignGrid({ list, locale, busy }: { list: PublicView[]; locale: Locale; busy: boolean }) {
  const t = useTranslations("Browse");
  const hydrated = useHydrated();
  const [all, setAll] = useState(false);
  const next = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (all) next.current?.focus();
  }, [all]);
  const shown = all ? list : list.slice(0, firstCards);
  return (
    <>
      {/* The e2e tests wait for data-hydrated. */}
      <ul className="browse-list list-grid" data-hydrated={hydrated}>
        {shown.map((view, index) => (
          <BrowseCard
            key={view.campaign.id}
            view={view}
            locale={locale}
            linkRef={index === firstCards ? next : undefined}
          />
        ))}
      </ul>
      {shown.length < list.length && (
        <div className="list-more">
          <button
            type="button"
            className="list-see-all"
            data-pk-mask="see-all"
            disabled={!hydrated || busy}
            onClick={() => setAll(true)}
          >
            {t("seeAll", { count: list.length })}
          </button>
        </div>
      )}
    </>
  );
}
