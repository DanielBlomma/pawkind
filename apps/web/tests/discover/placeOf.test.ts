import { expect, test } from "vitest";

import { placeOf, places } from "../../lib/places";

const offMap = ["sabah", "sarawak", "labuan"];

test("Sabah, Sarawak and Labuan are east of the map box, so they have no point", () => {
  for (const id of offMap) {
    expect(places[id].map, id).toBeUndefined();
    // East of the box: the projection of 99.6 to 104.7 °E (places.test.ts).
    expect(places[id].lon, id).toBeGreaterThan(105);
  }
});

test("no place and an unknown place have no coordinates", () => {
  expect(placeOf(null)).toBeUndefined();
  expect(placeOf("atlantis")).toBeUndefined();
  expect(placeOf("toString")).toBeUndefined();
});
