import { expect, test } from "vitest";

import { places } from "../../lib/places";

// The places of B-66 (services/api/app/places.json) and the dots of the artifact (Main.dc.html #map), in percent.
const ids = "johor kedah kelantan melaka negeri-sembilan pahang penang perak perlis sabah sarawak selangor terengganu kuala-lumpur labuan putrajaya";
const artifact = { penang: [13.2, 25.3], selangor: [34.4, 57.5], "kuala-lumpur": [41.1, 62.7], johor: [81.3, 90.2] };
const offMap = ["sabah", "sarawak", "labuan"];
// The linear projection that fits the four artifact dots: it gives the points of the other places.
const project = (lat: number, lon: number) => [(lon - 99.597) * 19.625, (6.938 - lat) * 16.556];

test("the table has each place id of B-66 once, and the four artifact places first", () => {
  expect(Object.keys(places).sort()).toEqual(ids.split(" ").sort());
  expect(Object.keys(places).slice(0, 4)).toEqual(["kuala-lumpur", "selangor", "penang", "johor"]);
});

test("the four artifact places have the artifact points", () => {
  for (const [id, point] of Object.entries(artifact)) expect(places[id].map, id).toEqual(point);
});

test("each point of the peninsula is the projection of its coordinates, within 0.3 %, inside the map", () => {
  const peninsula = Object.keys(places).filter((id) => !offMap.includes(id));
  expect(peninsula).toHaveLength(13);
  for (const id of peninsula) {
    const { lat, lon, map, side } = places[id];
    const [x, y] = project(lat, lon);
    expect(Math.abs(map![0] - x), id).toBeLessThanOrEqual(0.3);
    expect(Math.abs(map![1] - y), id).toBeLessThanOrEqual(0.3);
    expect(Math.min(...map!), id).toBeGreaterThan(0);
    expect(Math.max(...map!), id).toBeLessThan(100);
    expect(side, id).toBeDefined();
  }
});
