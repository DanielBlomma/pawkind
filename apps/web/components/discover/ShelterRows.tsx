import { useTranslations } from "next-intl";

import { placeOf } from "../../lib/places";
import type { ShelterSummary } from "../../lib/shelterList";

type Props = { rows: ShelterSummary[]; selected: string | null; onSelect: (id: string) => void };

/** The place line of a row: the place and its coordinates, or nothing for a shelter with no known place. */
function usePlaceLine() {
  const t = useTranslations();
  return (id: string | null) => {
    const place = placeOf(id);
    if (!id || !place) return null;
    const coords = t("DiscoverMap.coords", { lat: place.lat.toFixed(2), lon: place.lon.toFixed(2) });
    return `${t(`Locations.${id}`)} · ${coords}`;
  };
}

/** The numbered list (the ol gives the number to a screen reader): the text alternative of the map. */
export function ShelterRows({ rows, selected, onSelect }: Props) {
  const t = useTranslations("DiscoverMap");
  const placeLine = usePlaceLine();
  return (
    <ol className="map-rows">
      {rows.map((row, index) => {
        const line = placeLine(row.place);
        return (
          <li key={row.id} data-shelter={row.id}>
            <button type="button" className="map-row" aria-pressed={row.id === selected} onClick={() => onSelect(row.id)}>
              <span className="map-row-number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="map-row-text">
                <span className="map-row-name" data-pk-mask="map-name">
                  {row.name}
                </span>
                {line && (
                  <span className="map-row-place" data-pk-mask="map-place">
                    {line}
                  </span>
                )}
              </span>
              <span className="map-row-count" data-pk-mask="map-campaigns">
                {t("campaigns", { count: row.campaigns })}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
