import { test } from "../consoleErrors";

import { copyFields, maskedFields } from "../b92/fields";
import { openReference } from "../b92/reference";
import { fixArtifact } from "./fixes390";
import { topFields, topMatchesReference } from "./top";

// B-96: the hero, the counts bar and Chapter 01 of Discover are a port of Daniel's artifact (#2944, #2776).
// The snapshot shows the artifact with no animation, so the app is compared with reduced motion (no animation).
// At 390 the reference has the #2808 corrections of fixes390.ts; at 1280 it is the pure artifact.
for (const width of [1280, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: "reduce" });

    test("the artifact copy top part matches its reference picture", async ({ page }) => {
      await openReference(page);
      await fixArtifact(page, width);
      await copyFields(page, await maskedFields(page, topFields), topFields);
      await topMatchesReference(page, width);
    });

    test("the Discover top part matches the artifact picture", async ({ page }) => {
      await openReference(page);
      const fields = await maskedFields(page, topFields);
      await page.goto("/en", { waitUntil: "networkidle" });
      await copyFields(page, fields, topFields);
      await topMatchesReference(page, width);
    });
  });
}
