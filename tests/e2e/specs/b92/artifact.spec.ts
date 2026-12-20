import { test } from "@playwright/test";

import { copyFields, maskedFields } from "./fields";
import { matchesReference, openReference } from "./reference";

// B-92: Discover is a port of Daniel's artifact (#2944). The reference pictures are in docs/design/artifact.
for (const width of [1280, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("the artifact copy matches its reference picture", async ({ page }) => {
      await openReference(page);
      await copyFields(page, await maskedFields(page));
      await matchesReference(page, width);
    });

    test("Discover matches the artifact picture", async ({ page }) => {
      await openReference(page);
      const fields = await maskedFields(page);
      await page.goto("/en", { waitUntil: "networkidle" });
      await copyFields(page, fields);
      await matchesReference(page, width);
    });
  });
}
