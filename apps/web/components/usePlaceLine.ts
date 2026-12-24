import { useTranslations } from "next-intl";

import { placeOf } from "../lib/places";

/**
 * The place line of a shelter, as in the artifact: the place and its coordinates ("Kuala Lumpur · 3.14°N 101.69°E"),
 * or null for a shelter with no known place. The map rows and the eyebrow of the shelter page use it (B-75).
 */
export function usePlaceLine() {
  const t = useTranslations();
  return (id: string | null) => {
    const place = placeOf(id);
    if (!id || !place) return null;
    const coords = t("DiscoverMap.coords", { lat: place.lat.toFixed(2), lon: place.lon.toFixed(2) });
    return `${t(`Locations.${id}`)} · ${coords}`;
  };
}
