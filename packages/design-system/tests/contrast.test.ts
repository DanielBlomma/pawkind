import { expect, test } from "vitest";

import { contrastRatio } from "../src/contrast";

test("black on white has the maximum ratio 21:1", () => {
  expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
});

test("the ratio is the same in both directions", () => {
  expect(contrastRatio("#FFFFFF", "#767676")).toBeCloseTo(contrastRatio("#767676", "#FFFFFF"), 10);
});

test("#767676 on white is 4.54:1, the known lightest grey for normal text", () => {
  expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
});

test("a colour that is not #RRGGBB is an error", () => {
  expect(() => contrastRatio("red", "#FFFFFF")).toThrow();
});
