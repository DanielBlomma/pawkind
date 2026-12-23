import { test } from "../consoleErrors";
import { pictureURL } from "../../webServers";

import { copyFields, maskedFields } from "../b92/fields";
import { openReference } from "../b92/reference";
import { belowMatchesReference } from "./below";
import { fixArtifact } from "./fixes390";

// B-96: all of Discover below the header is a port of Daniel's artifact (#2944, #2776). The snapshot shows the
// artifact with no animation, so the app is compared with reduced motion. At 390 the reference has the #2808
// corrections of fixes390.ts; at 1280 it is the pure artifact.
for (const width of [1280, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: "reduce" });

    test("the artifact copy below the header matches its reference picture", async ({ page }) => {
      await openReference(page);
      await fixArtifact(page, width);
      await copyFields(page, await maskedFields(page));
      await belowMatchesReference(page, width);
    });

    test("Discover below the header matches the artifact picture", async ({ page }) => {
      await openReference(page);
      const fields = await maskedFields(page);
      await page.goto(`${pictureURL}/en`, { waitUntil: "networkidle" });
      await copyFields(page, fields);
      await belowMatchesReference(page, width);
    });
  });
}
