import { expect, test } from "vitest";

import places from "../../../../services/api/app/places.json";
import { locationValues } from "../../lib/demoTypes";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

/** B-66: one list of places for the API and the web (#3255), with a label of each place in en and ms. */
test("the web places are the places of the API", () => {
  expect(locationValues).toEqual(places);
  expect(places).toHaveLength(16);
});

test("each message file has a label for each place, and no other place", () => {
  for (const messages of [en, ms]) expect(Object.keys(messages.Locations).sort()).toEqual([...places].sort());
});
