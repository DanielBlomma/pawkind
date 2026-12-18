import { expect, test } from "@playwright/test";

import { pages, saveReceipt } from "../pages";
import { functions } from "./functions";

test.describe("the simplified view", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const locale of ["en", "ms"]) {
    for (const path of pages) {
      test(`/${locale}${path} keeps all controls and all text of the standard view`, async ({ page }) => {
        await saveReceipt(page);
        await page.goto(`/${locale}${path}`);
        // The receipt page shows its content after the browser reads the storage.
        await expect(page.locator("main h1")).toBeVisible();
        const standard = await functions(page);
        expect(standard.controls.length).toBeGreaterThan(9);

        await page.evaluate(() => localStorage.setItem("pawkind-view", "simple"));
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("data-view", "simple");
        await expect(page.locator("main h1")).toBeVisible();
        expect(await functions(page)).toEqual(standard);
      });
    }
  }
});
