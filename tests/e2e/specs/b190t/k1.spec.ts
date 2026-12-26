import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectWidth } from "./bar";
import { expectInside } from "./inside";
import { ratioOf } from "./ratio";
import { barOf, colours, openShelter, views } from "./shelter";

// B-190 criterion 1: the bar has the marigold fill on the dark track, and the fill has the width of the API amounts.
for (const { locale, width } of views) {
  test(`k1 /${locale} at ${width}: the marigold fill on the dark track has the width of the percent`, async ({ page, request }) => {
    await openShelter(page, { locale, width, theme: "default" });
    for (const [id, seed] of [["milo-vaccines", 0.24], ["max-sterilisation", 0.7]] as const) {
      const ratio = await ratioOf(request, id);
      expect(ratio, id).toBe(seed);
      const bar = await barOf(page, id, ratio);
      expectWidth(bar, ratio, colours.default);
      expectInside(bar, colours.default);
    }
    if (locale === "en") await proof(page, `k1-${width}`, page.locator("#campaigns .browse-list"));
  });
}
