import { expect, test } from "vitest";

import { day, iso, labels, now } from "./clock";

// B-73 K1: New is a published time from 0 to 7 days before now, both limits included. A fixed clock.
test.each([
  ["now", iso(now), true],
  ["exactly 7 days ago", iso(now - 7 * day), true],
  ["7 days and 1 ms ago", iso(now - 7 * day - 1), false],
  ["14 days ago", iso(now - 14 * day), false],
  ["1 ms in the future", iso(now + 1), false],
  ["no published time (undefined)", undefined, false],
  ["no published time (null)", null, false],
  ["a time that is not a date", "not a date", false],
])("New: published %s", (_, published_at, expected) => {
  expect(labels({ published_at })).toEqual(expected ? ["new"] : []);
});
