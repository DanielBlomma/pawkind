import { expect, test } from "vitest";

import { labels } from "./clock";

// B-73 K1: Almost there is 80 % or more of a positive target, also at and above the target (#2827).
test.each([
  ["79 %", 790, 1000, false],
  ["80 %", 800, 1000, true],
  ["99 %", 990, 1000, true],
  ["100 %", 1000, 1000, true],
  ["above the target", 1500, 1000, true],
  ["80 % with sen", 800.16, 1000.2, true],
  ["just under 80 % with sen", 800.15, 1000.2, false],
  ["a target of 0", 0, 0, false],
  ["a target of 0 with money", 50, 0, false],
  ["a negative target", 10, -100, false],
])("Almost there: %s", (_, raised, target, expected) => {
  expect(labels({ raised, target })).toEqual(expected ? ["almostThere"] : []);
});
