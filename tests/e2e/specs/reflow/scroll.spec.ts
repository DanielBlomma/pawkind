import { expect, test } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { locales, saveSettings, settingModes } from "../pages";
import { viewports } from "./viewports";

/** In the browser: the horizontal scroll and each element outside the page. */
function outsideOfPage() {
  const width = document.documentElement.clientWidth;
  const outside = [...document.body.querySelectorAll("*")]
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5);
    })
    .map((element) => element.outerHTML.slice(0, 80));
  return { scroll: document.documentElement.scrollWidth - width, outside };
}

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        for (const path of prototypePages) {
          test(`/${locale}${path} has no horizontal scroll and no content outside the page (${mode.name})`, async ({ page }) => {
            await saveSettings(page, mode.storage);
            await prepare(page);
            await page.goto(`/${locale}${path}`);
            // The receipt page shows its content after the browser reads the storage.
            await expect(page.locator("main h1")).toBeVisible();
            const result = await page.evaluate(outsideOfPage);
            expect(result).toEqual({ scroll: 0, outside: [] });
          });
        }
      }
    }
  });
}
