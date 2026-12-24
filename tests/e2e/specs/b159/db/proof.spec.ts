import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { expectedGroups } from "../proofExpect";
import { openSaved, shot } from "../proofOpen";
import { only, savedAttrs, wrongAttrs } from "../proofPick";
import { savedFacts } from "../sourceLang";

// plan-b159 T2: k1 the saved age and care need keep the saved language, k2 the labels keep the page language,
// on the page in the other language, at 1280 and 390. A db spec, because it adds an approved shelter (#3385).
const cases = [["ms", "en", "k1"], ["en", "ms", "k2"]] as const;
for (const width of [1280, 390]) {
  for (const [saved, other, k] of cases) {
    test(`a draft saved in ${saved}, on the ${other} page at ${width}: values in ${saved}, labels in ${other}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 900 });
      const { html, groups } = await openSaved(page, saved, other);
      const expected = expectedGroups(saved, other);
      expect(html).toBe(other);
      expect.soft(only(groups, "DD"), "k1: the values").toEqual(only(expected, "DD"));
      expect.soft(savedAttrs(groups, savedFacts[saved]), "k1: own lang").toEqual([saved, saved, saved]);
      expect.soft(only(groups, "DT"), "k2: the labels").toEqual(only(expected, "DT"));
      expect.soft(wrongAttrs(groups, other, savedFacts[saved]), "k1 k2: own lang of the others").toEqual([]);
      await shot(page, `${k}-${width}`);
    });
  }
}
