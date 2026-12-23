import { useTranslations } from "next-intl";

import { discoverCounts } from "../../lib/discoverCounts";
import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterSummary } from "../../lib/shelterList";
import { LiveDot } from "./icons";

type Props = { list: PublicView[] | null; shelters: ShelterSummary[] | null };

/**
 * The black bar of the hero: real counts from the API. The shelter count links to the map chapter. When the API does
 * not answer, the bar has no counts.
 */
export function HeroBar({ list, shelters }: Props) {
  const t = useTranslations();
  const counts = discoverCounts(list, shelters);
  return (
    <div className="hero-bar">
      {counts && (
        <>
          <p data-pk-mask="hero-campaigns">
            <LiveDot />
            {"\u00a0 "}
            {t("Discover.live", { count: counts.open })}
          </p>
          <p data-pk-mask="hero-shelters">
            <a href="#map" className="hero-shelters">
              {[t("Discover.shelters", { count: counts.shelters }), ...counts.places.map((place) => t(`Locations.${place}`))].join(" · ")}
            </a>
          </p>
        </>
      )}
      {/* The arrow is decoration, the same as a scroll bar. */}
      <p className="hero-scroll" aria-hidden="true">
        {t("Discover.scroll")}
      </p>
    </div>
  );
}
