/** A place: its coordinates, its map point in %, its label side and the px shift of its button (not of its dot). */
export type Place = { lat: number; lon: number; map?: [x: number, y: number]; side?: "left" | "right"; shift?: number };

/**
 * Each B-66 place id (services/api/app/places.json): the artifact city, else the capital. The order is the hero order.
 * The first four points are the artifact dots, the others their linear projection (tests/discover/places.test.ts).
 */
export const places: Record<string, Place> = {
  "kuala-lumpur": { lat: 3.14, lon: 101.69, map: [41.1, 62.7], side: "right", shift: 15 },
  selangor: { lat: 3.45, lon: 101.35, map: [34.4, 57.5], side: "left", shift: -15 },
  penang: { lat: 5.41, lon: 100.27, map: [13.2, 25.3], side: "right" },
  johor: { lat: 1.49, lon: 103.74, map: [81.3, 90.2], side: "left" },
  kedah: { lat: 6.12, lon: 100.37, map: [15.2, 13.5], side: "right" },
  kelantan: { lat: 6.13, lon: 102.24, map: [51.9, 13.4], side: "left" },
  melaka: { lat: 2.19, lon: 102.25, map: [52.1, 78.6], side: "right" },
  "negeri-sembilan": { lat: 2.73, lon: 101.94, map: [46, 69.7], side: "right" },
  pahang: { lat: 3.81, lon: 103.33, map: [73.3, 51.8], side: "left" },
  perak: { lat: 4.6, lon: 101.08, map: [29.1, 38.7], side: "right" },
  perlis: { lat: 6.44, lon: 100.2, map: [11.8, 8.2], side: "right" },
  sabah: { lat: 5.98, lon: 116.07 },
  sarawak: { lat: 1.55, lon: 110.34 },
  terengganu: { lat: 5.33, lon: 103.14, map: [69.5, 26.6], side: "left" },
  labuan: { lat: 5.28, lon: 115.24 },
  putrajaya: { lat: 2.93, lon: 101.69, map: [41.1, 66.4], side: "right" },
};

/** The place of an id, or undefined for no place and for an id that the table does not have. */
export function placeOf(id: string | null) {
  return id !== null && Object.hasOwn(places, id) ? places[id] : undefined;
}
