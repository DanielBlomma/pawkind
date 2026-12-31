import { useTranslations } from "next-intl";

import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterSummary } from "../../lib/shelterList";
import { MapError } from "./MapError";
import { MapExplorer } from "./MapExplorer";

type Props = { shelters: ShelterSummary[] | null; list: PublicView[] | null };

/**
 * Chapter 01 of Discover (B-75), ported from the artifact: where each approved shelter is. The count of the heading
 * is the public list, the same list as the hero bar. When the API does not give the shelters, the chapter shows the
 * error. When only the campaigns (list) fail, the shelters stay (B-228).
 */
export function MapChapter({ shelters, list }: Props) {
  const t = useTranslations("DiscoverMap");
  return (
    <section id="map" className="pk-dark discover-map">
      <div className="map-inner">
        <div className="map-intro">
          <div>
            <p className="map-chapter">{t("chapter")}</p>
            <h2 className="map-title">
              {shelters ? <span data-pk-mask="map-count">{t("title", { count: shelters.length })}</span> : t("titleNone")}
              <br />
              {t("titleEnd")}
            </h2>
          </div>
          <p className="map-text">{t("text")}</p>
        </div>
        {shelters ? <MapExplorer shelters={shelters} list={list} /> : <MapError />}
      </div>
    </section>
  );
}
