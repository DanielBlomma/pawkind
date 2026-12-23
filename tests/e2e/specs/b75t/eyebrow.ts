import { placeOf } from "../../../../apps/web/lib/places";
import { fill, texts, type Loc } from "../b75/shelter";

/** The eyebrow of the hero, as the artifact: "Shelter · place · coordinates", or "Shelter" with no place (#2748). */
export function eyebrow(locale: Loc, id: string | null) {
  const t = texts[locale];
  const place = placeOf(id);
  if (!id || !place) return t.ShelterPage.eyebrowNoPlace;
  const coords = fill(t.DiscoverMap.coords, { lat: place.lat.toFixed(2), lon: place.lon.toFixed(2) });
  return `${fill(t.ShelterPage.eyebrow, { place: t.Locations[id as keyof typeof t.Locations] })} · ${coords}`;
}
