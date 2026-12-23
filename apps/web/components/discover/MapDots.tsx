import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { places } from "../../lib/places";
import { mapDots } from "../../lib/shelterMap";
import type { ShelterSummary } from "../../lib/shelterList";

type Props = { rows: ShelterSummary[]; selected: string | null; onSelect: (id: string) => void };

/** The point of a dot in percent, and the shift of its button box in px (the dot stays on the point). */
function dotStyle(place: string) {
  const { map: [x, y] = [0, 0], shift = 0 } = places[place];
  return { left: `${x}%`, top: `${y}%`, "--map-shift": `${shift}px` } as CSSProperties;
}

/**
 * One native button for each place on the map. It selects the first shelter of the place, the same as its row.
 * The dot of the place of the selected shelter shows the highlight, also when the row of a second shelter selects it.
 */
export function MapDots({ rows, selected, onSelect }: Props) {
  const t = useTranslations();
  const on = rows.find(({ id }) => id === selected)?.place;
  return mapDots(rows).map(({ place, shelter }) => {
    const name = t(`Locations.${place}`);
    const side = places[place].side ?? "right";
    return (
      <button
        key={place}
        type="button"
        className={`map-dot map-dot--${side}${place === on ? " map-dot--on" : ""}`}
        style={dotStyle(place)}
        aria-label={t("DiscoverMap.dot", { name: shelter.name, place: name })}
        aria-pressed={shelter.id === selected}
        onClick={() => onSelect(shelter.id)}
      >
        <span className="map-ring" aria-hidden="true" />
        <span className="map-point" aria-hidden="true" />
        <span className="map-label" data-pk-mask="map-dot">
          {name}
        </span>
      </button>
    );
  });
}
