import { readFileSync } from "node:fs";

import { expect } from "@playwright/test";

import { copyFields, maskedFields } from "../b92/fields";
import { openReference } from "../b92/reference";
import { test } from "../consoleErrors";
import { pictureURL } from "../../webServers";
import { diffRatio } from "./diff";

// B-96 criterion 3: all of Discover below the header against the committed reference picture, with the API data
// masked. The count is stricter than the picture test: each pixel with a colour change counts, also anti-aliased.
const reference = (width: number) => new URL(`../../../../docs/design/artifact/discover-${width}.png`, import.meta.url);

for (const width of [1280, 390]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: "reduce" });

    test("Discover below the header has at most 2 % different pixels", async ({ page }, info) => {
      await openReference(page);
      const fields = await maskedFields(page);
      await page.goto(`${pictureURL}/en`, { waitUntil: "networkidle" });
      await copyFields(page, fields);
      await page.evaluate(() => document.fonts.ready);
      const top = await page.evaluate(() => Math.ceil(document.querySelector("header")!.getBoundingClientRect().bottom + window.scrollY));
      const height = await page.evaluate((top) => document.documentElement.scrollHeight - top, top);
      const options = { fullPage: true, clip: { x: 0, y: top, width, height }, animations: "disabled", caret: "hide" } as const;
      const shot = await page.screenshot({ ...options, mask: [page.locator("[data-pk-mask]")] });
      const ratio = await diffRatio(page, readFileSync(reference(width)), shot);
      info.annotations.push({ type: "different pixels", description: `${(ratio * 100).toFixed(2)} %` });
      console.log(`width ${width}: ${(ratio * 100).toFixed(2)} % different pixels`);
      expect(ratio).toBeLessThanOrEqual(0.02);
    });
  });
}
