import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterSummary } from "../../lib/shelterList";
import { MapError } from "./MapError";
import { MapExplorer } from "./MapExplorer";

type Props = { shelters: ShelterSummary[] | null; list: PublicView[] | null };

/**
 * Chapter 03 of Discover (B-75), ported from the artifact: where each approved shelter is. The count of the heading
 * is the public list, the same list as the hero bar. When the API does not answer, the chapter shows the error.
 */
export function MapChapter({ shelters, list }: Props) {
  const t = useTranslations("DiscoverMap");
  const ready = shelters && list;
  return (
    <section id="map" className="pk-dark discover-map">
      <div className="map-inner">
        <div className="map-intro">
          <div>
            <p className="map-chapter">{t("chapter")}</p>
            <h2 className="map-title">
              {ready ? <span data-pk-mask="map-count">{t("title", { count: shelters.length })}</span> : t("titleNone")}
              <br />
              {t("titleEnd")}
            </h2>
          </div>
          <p className="map-text">{t("text")}</p>
        </div>
        {ready ? <MapExplorer shelters={shelters} list={list} /> : <MapError />}
      </div>
    </section>
  );
}
