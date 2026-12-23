/** The side of the map label of a place, and the shift of its dot in CSS px (a line marks the true point). */
type Label = { side?: "left" | "right"; shift?: number };
export type Place = { lat: number; lon: number } & Label;

/**
 * The fixed coordinates of each B-66 place id (services/api/app/places.json): the artifact city, else the capital.
 * The order is the order of the hero places and of the default dot. KL and Selangor shift apart (44 px buttons).
 */
export const places: Record<string, Place> = {
  "kuala-lumpur": { lat: 3.14, lon: 101.69, side: "right", shift: 16 },
  selangor: { lat: 3.45, lon: 101.35, side: "left", shift: -16 },
  penang: { lat: 5.41, lon: 100.27, side: "right" },
  johor: { lat: 1.49, lon: 103.74, side: "left" },
  kedah: { lat: 6.12, lon: 100.37, side: "right" },
  kelantan: { lat: 6.13, lon: 102.24, side: "left" },
  melaka: { lat: 2.19, lon: 102.25, side: "right" },
  "negeri-sembilan": { lat: 2.73, lon: 101.94, side: "right" },
  pahang: { lat: 3.81, lon: 103.33, side: "left" },
  perak: { lat: 4.6, lon: 101.08, side: "right" },
  perlis: { lat: 6.44, lon: 100.2, side: "right" },
  sabah: { lat: 5.98, lon: 116.07 },
  sarawak: { lat: 1.55, lon: 110.34 },
  terengganu: { lat: 5.33, lon: 103.14, side: "left" },
  labuan: { lat: 5.28, lon: 115.24 },
  putrajaya: { lat: 2.93, lon: 101.69, side: "right" },
};

/** The place of an id, or undefined for no place and for an id that the table does not have. */
export function placeOf(id: string | null) {
  return id !== null && Object.hasOwn(places, id) ? places[id] : undefined;
}

/** The point on the map in percent: linear, fitted to the 4 artifact dots. Outside the box (Sabah ...) is null. */
export function mapPoint({ lat, lon }: Place) {
  const x = (lon - 99.597) * 19.625;
  const y = (6.938 - lat) * 16.556;
  return x >= 0 && x <= 100 && y >= 0 && y <= 100 ? { x, y } : null;
}
