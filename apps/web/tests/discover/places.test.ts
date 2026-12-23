import { expect, test } from "vitest";

import { mapPoint, placeOf, places } from "../../lib/places";

// The places of B-66 (services/api/app/places.json) and the dots of the artifact (Main.dc.html #map), in percent.
const ids = "johor kedah kelantan melaka negeri-sembilan pahang penang perak perlis sabah sarawak selangor terengganu kuala-lumpur labuan putrajaya";
const artifact = { penang: [13.2, 25.3], selangor: [34.4, 57.5], "kuala-lumpur": [41.1, 62.7], johor: [81.3, 90.2] };
const offMap = ["sabah", "sarawak", "labuan"];

test("the table has each place id of B-66 once, and the four artifact places first", () => {
  expect(Object.keys(places).sort()).toEqual(ids.split(" ").sort());
  expect(Object.keys(places).slice(0, 4)).toEqual(["kuala-lumpur", "selangor", "penang", "johor"]);
});

test("the projection puts the four artifact places within 0.3 % of the artifact dots", () => {
  for (const [id, [x, y]] of Object.entries(artifact)) {
    const point = mapPoint(places[id])!;
    expect(Math.abs(point.x - x), id).toBeLessThanOrEqual(0.3);
    expect(Math.abs(point.y - y), id).toBeLessThanOrEqual(0.3);
  }
});

test("Sabah, Sarawak and Labuan are not on the map, and the 13 places of the peninsula are", () => {
  for (const id of offMap) expect(mapPoint(places[id]), id).toBeNull();
  const peninsula = Object.keys(places).filter((id) => !offMap.includes(id));
  expect(peninsula).toHaveLength(13);
  for (const id of peninsula) expect(places[id].side, id).toBeDefined();
  for (const id of peninsula) expect(mapPoint(places[id]), id).not.toBeNull();
});

test("no place and an unknown place have no coordinates", () => {
  expect(placeOf(null)).toBeUndefined();
  expect(placeOf("atlantis")).toBeUndefined();
  expect(placeOf("toString")).toBeUndefined();
});
