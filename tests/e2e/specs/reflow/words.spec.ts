import { expect, test } from "@playwright/test";

import { locales, pages, saveReceipt, saveSettings, settingModes } from "../pages";
import { viewports } from "./viewports";

/** In the browser: each heading word that is wider than its heading, so overflow-wrap breaks it inside the word. */
function brokenWords(headings: Element[]) {
  return headings.flatMap((heading) =>
    (heading.textContent ?? "").split(/\s+/).filter((word) => {
      const probe = document.createElement("span");
      probe.style.whiteSpace = "nowrap";
      probe.textContent = word;
      heading.append(probe);
      const tooWide = probe.getBoundingClientRect().width > heading.clientWidth + 0.5;
      probe.remove();
      return tooWide;
    }),
  );
}

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        for (const path of pages) {
          test(`/${locale}${path} has no heading word that breaks inside the word (${mode.name})`, async ({ page }) => {
            await saveSettings(page, mode.storage);
            await saveReceipt(page);
            await page.goto(`/${locale}${path}`);
            // The receipt page shows its content after the browser reads the storage.
            await expect(page.locator("main h1")).toBeVisible();
            // overflow-wrap breaks a long word without a hyphen. Each word must fit on one line of its heading.
            const broken = await page.locator("h1, h2").evaluateAll(brokenWords);
            expect(broken).toEqual([]);
          });
        }
      }
    }
  });
}
