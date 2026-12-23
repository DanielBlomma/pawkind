import { expect } from "@playwright/test";

import { copyFields, maskedFields } from "../b92/fields";
import { openReference } from "../b92/reference";
import { fixArtifact } from "../b96/fixes390";
import { test } from "../consoleErrors";
import { pictureURL } from "../../webServers";
import { decidedArtifact, howTexts } from "./decided";
import { diffRatio } from "./diff";
import { parts } from "./parts";
import { partShots } from "./shots";

// B-96 criteria 1 and 2: each part of Discover against the same part of the artifact snapshot, at 1280 and 390, with
// the API data masked. A whole-page limit can hide one part that is very different, so each part has a 2 % limit.
// Each pixel with a colour change counts, also an anti-aliased pixel.
const limit = 0.02;

for (const width of [1280, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: "reduce" });

    test("each part of Discover follows the same part of the artifact", async ({ page }, info) => {
      await openReference(page);
      await fixArtifact(page, width);
      await decidedArtifact(page);
      const fields = await maskedFields(page);
      await copyFields(page, fields);
      const art = await partShots(page, "art");
      await page.goto(`${pictureURL}/en`, { waitUntil: "networkidle" });
      await expect(page.locator("#how p")).toHaveText(howTexts);
      await copyFields(page, fields);
      const app = await partShots(page, "app");
      const ratios: Record<string, number> = {};
      for (const [i, { name }] of parts.entries()) ratios[name] = await diffRatio(page, art[i], app[i]);
      const report = Object.entries(ratios).map(([name, ratio]) => `${name} ${(ratio * 100).toFixed(2)} %`);
      info.annotations.push({ type: "different pixels", description: report.join(", ") });
      console.log(`width ${width}, different pixels: ${report.join(", ")}`);
      for (const [name, ratio] of Object.entries(ratios)) expect.soft(ratio, name).toBeLessThanOrEqual(limit);
    });
  });
}
