import { expect } from "@playwright/test";

import { checkBrowse, proof } from "./b42/browse";
import { locales, longTitle, modes, widths } from "./b42/drawings";
import { test } from "./consoleErrors";
import { saveSettings } from "./pages";
import { seeAllCards } from "./seeAll";

// K2 edge case of B-42. The K1 tests are in b42-k1.spec.ts and the other K2 tests are in b42-k2.spec.ts.
for (const width of widths) {
  for (const locale of locales) {
    for (const mode of [modes[0], modes[3]]) {
      const where = `${width} CSS px, ${locale}, ${mode.name}`;

      test(`K2 edge case: a long campaign title on each browse card keeps the full drawing at ${where}`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}`);
        // A change of the text before the hydration gives a text mismatch (React error #418).
        await expect(page.locator(".browse-list")).toHaveAttribute("data-hydrated", "true");
        await seeAllCards(page);
        const links = page.locator(".browse-list .browse-link");
        await expect(links).toHaveCount(8);
        await links.evaluateAll((elements, title) => {
          for (const element of elements) element.textContent = title;
        }, longTitle);
        await expect(links.first()).toHaveText(longTitle);
        await checkBrowse(page, locale, `${where}, long title`);
        if (locale === "en" && mode.name === "standard") await proof(page, `k2-long-title-${width}`, page.locator(".browse-list"));
      });
    }
  }
}
