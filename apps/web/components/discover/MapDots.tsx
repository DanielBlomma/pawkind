import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { mapPoint, places } from "../../lib/places";
import { mapDots } from "../../lib/shelterMap";
import type { ShelterSummary } from "../../lib/shelterList";

type Props = { rows: ShelterSummary[]; selected: string | null; onSelect: (id: string) => void };

/** The place of a dot as CSS: the point in percent, the shift in px. The line goes back to the true point. */
function dotStyle(place: string) {
  const { shift = 0, ...known } = places[place];
  const point = mapPoint(known)!;
  return { left: `calc(${point.x}% + ${shift}px)`, top: `${point.y}%`, "--map-shift": `${shift}px` } as CSSProperties;
}

/** One native button for each place on the map. It selects the first shelter of the place, the same as its row. */
export function MapDots({ rows, selected, onSelect }: Props) {
  const t = useTranslations();
  return mapDots(rows).map(({ place, shelter }) => {
    const name = t(`Locations.${place}`);
    const pressed = shelter.id === selected;
    const side = places[place].side ?? "right";
    return (
      <button
        key={place}
        type="button"
        className={`map-dot map-dot--${side}`}
        style={dotStyle(place)}
        aria-label={t("DiscoverMap.dot", { name: shelter.name, place: name })}
        aria-pressed={pressed}
        onClick={() => onSelect(shelter.id)}
      >
        <span className="map-line" aria-hidden="true" />
        <span className="map-ring" aria-hidden="true" />
        <span className="map-point" aria-hidden="true" />
        <span className="map-label" data-pk-mask="map-dot">
          {name}
        </span>
      </button>
    );
  });
}
