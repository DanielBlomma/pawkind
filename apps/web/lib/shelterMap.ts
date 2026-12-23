import { mapPoint, placeOf, places } from "./places";
import type { ShelterSummary } from "./shelterList";

/** The latitude of a shelter on the map. A shelter that is not on the map comes last. */
function latitude({ place }: ShelterSummary) {
  const known = placeOf(place);
  return known && mapPoint(known) ? known.lat : -100;
}

/** The rows of the list: north to south, as the artifact, then the shelters that are not on the map. */
export function mapRows(list: ShelterSummary[]) {
  return [...list].sort((a, b) => latitude(b) - latitude(a));
}

/** One dot for each place on the map, in the order of the rows. A dot selects the first shelter of its place. */
export function mapDots(rows: ShelterSummary[]) {
  const dots = new Map<string, ShelterSummary>();
  for (const row of rows) {
    const place = placeOf(row.place);
    if (row.place && place && mapPoint(place) && !dots.has(row.place)) dots.set(row.place, row);
  }
  return [...dots].map(([place, shelter]) => ({ place, shelter }));
}

/** The first selection: the dot of the first place of the table (KL, as the artifact), else the first row. */
export function firstSelected(rows: ShelterSummary[]) {
  const dots = mapDots(rows);
  const order = Object.keys(places);
  const first = dots.sort((a, b) => order.indexOf(a.place) - order.indexOf(b.place))[0];
  return first?.shelter.id ?? rows[0]?.id ?? null;
}

/** The places of the shelters in the order of the table, also the places that are not on the map. */
export function shelterPlaces(list: ShelterSummary[]) {
  const used = new Set(list.map(({ place }) => place));
  return Object.keys(places).filter((place) => used.has(place));
}
