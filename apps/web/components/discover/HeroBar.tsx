import { useTranslations } from "next-intl";

import { discoverCounts } from "../../lib/discoverCounts";
import type { PublicView } from "../../lib/publicCampaign";
import { LiveDot } from "./icons";

/** The black bar of the hero: real counts from the API. When the API does not answer, the bar has no counts. */
export function HeroBar({ list }: { list: PublicView[] | null }) {
  const t = useTranslations();
  const counts = list && discoverCounts(list);
  const places = (list: string[]) => list.map((place) => t(`Locations.${place}`)).join(" · ");
  return (
    <div className="hero-bar">
      {counts && (
        <>
          <p data-pk-mask="hero-campaigns">
            <LiveDot />
            {"\u00a0 "}
            {t("Discover.live", { count: counts.open })}
          </p>
          <p data-pk-mask="hero-shelters">{t("Discover.shelterPlaces", { count: counts.shelters, places: places(counts.places) })}</p>
        </>
      )}
      {/* The arrow is decoration, the same as a scroll bar. */}
      <p className="hero-scroll" aria-hidden="true">
        {t("Discover.scroll")}
      </p>
    </div>
  );
}
