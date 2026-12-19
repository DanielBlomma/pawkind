import { expect, test } from "vitest";

import { type ColorToken, contrastPairs } from "../src/tokens";

test("the pairs check the default, focus, error and disabled states", () => {
  const states = new Set(contrastPairs.map((pair) => pair.state));
  expect([...states].sort()).toEqual(["default", "disabled", "error", "focus"]);
});

test("the pairs check each text token on the page and on a card", () => {
  const texts: ColorToken[] = ["foreground", "foregroundMuted", "link"];
  for (const foreground of texts) {
    for (const background of ["surface", "surfaceRaised"]) {
      const pair = contrastPairs.find((p) => p.foreground === foreground && p.background === background);
      expect(pair?.kind, `${foreground} on ${background}`).toBe("text");
    }
  }
});

test("the focus outline has 3:1 or more on each background in the pairs", () => {
  const backgrounds = new Set(contrastPairs.map((pair) => pair.background));
  backgrounds.delete("primaryAction"); // The outline offset puts the ring outside the button.
  backgrounds.delete("disabledSurface"); // A disabled control cannot get the focus.
  const focus = new Set(contrastPairs.filter((pair) => pair.foreground === "focus").map((pair) => pair.background));
  expect([...focus].sort()).toEqual([...backgrounds].sort());
});
