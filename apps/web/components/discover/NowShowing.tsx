import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { placeOf } from "../../lib/places";
import type { PublicView } from "../../lib/publicCampaign";
import type { ShelterSummary } from "../../lib/shelterList";
import { MapEntry } from "./MapEntry";

type Props = { shelter: ShelterSummary; list: PublicView[] | null };

/**
 * The card of the selected shelter: its place, its name, its published campaigns and a link to its page. Without the list
 * (null, the API failed), the card says nothing about the campaigns.
 */
export function NowShowing({ shelter, list }: Props) {
  const t = useTranslations();
  const campaigns = list?.filter((view) => view.shelter.id === shelter.id);
  const place = shelter.place && placeOf(shelter.place) ? t(`Locations.${shelter.place}`) : null;
  return (
    <div className="map-card">
      <p className="map-card-label" data-pk-mask="map-showing">
        {place ? t("DiscoverMap.showing", { place }) : t("DiscoverMap.showingNoPlace")}
      </p>
      <h3 className="map-card-name" data-pk-mask="map-shelter">
        {shelter.name}
      </h3>
      {campaigns && campaigns.length > 0 && (
        <ul className="map-entries">
          {campaigns.map((view) => (
            <MapEntry key={view.campaign.id} view={view} />
          ))}
        </ul>
      )}
      {campaigns?.length === 0 && <p className="map-card-none">{t("DiscoverMap.none")}</p>}
      <Link href={`/shelter/${encodeURIComponent(shelter.id)}`} className="map-card-link">
        {t("DiscoverMap.visit")}
      </Link>
    </div>
  );
}
