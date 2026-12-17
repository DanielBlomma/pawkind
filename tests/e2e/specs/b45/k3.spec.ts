import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { seriousAxeIssues } from "../axeSteps";
import { takePictures } from "../proofSteps";
import { changeLanguage, expect404PageIn } from "./steps";

test.use({ document404: true });

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });

    test("K3 on /ms/a.b, English opens /en/a.b in en, and Bahasa Melayu opens /ms/a.b again", async ({ page }) => {
      expect((await page.goto("/ms/a.b"))?.status()).toBe(404);
      await expect404PageIn(page, "ms");
      await changeLanguage(page, "en", "a.b");
      if (javaScriptEnabled) {
        await page.waitForLoadState("networkidle");
        expect(await seriousAxeIssues(page)).toEqual([]);
        await takePictures(page, "k3");
      }
      await changeLanguage(page, "ms", "a.b");
    });
  });
}
