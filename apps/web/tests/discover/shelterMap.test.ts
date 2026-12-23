import { expect, test } from "vitest";

import { firstSelected, mapDots, mapRows } from "../../lib/shelterMap";

const shelter = (id: string, place: string | null) => ({ id, name: id, place, campaigns: 1 });
// The API order is the name order.
const list = [
  shelter("happy", null),
  shelter("island", "penang"),
  shelter("johor", "johor"),
  shelter("kl-a", "kuala-lumpur"),
  shelter("kl-b", "kuala-lumpur"),
  shelter("sabah", "sabah"),
  shelter("selangor", "selangor"),
];

test("the rows go north to south, then the shelters that are not on the map, in the API order", () => {
  expect(mapRows(list).map(({ id }) => id)).toEqual(["island", "selangor", "kl-a", "kl-b", "johor", "happy", "sabah"]);
});

test("one dot for each place on the map, in the row order, with the first shelter of the place", () => {
  const dots = mapDots(mapRows(list)).map(({ place, shelter }) => `${place}:${shelter.id}`);
  expect(dots).toEqual(["penang:island", "selangor:selangor", "kuala-lumpur:kl-a", "johor:johor"]);
});

test("the first selection is the dot of the first place of the table, else the first row", () => {
  expect(firstSelected(mapRows(list))).toBe("kl-a");
  expect(firstSelected(mapRows([shelter("j", "johor"), shelter("p", "penang")]))).toBe("p");
  expect(firstSelected(mapRows([shelter("n", null), shelter("s", "sabah")]))).toBe("n");
  expect(firstSelected([])).toBeNull();
});
