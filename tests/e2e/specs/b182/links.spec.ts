import { expect } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import { test } from "../consoleErrors";
import { locales } from "../pages";

// B-182: after the move of the map section, the links to the map still open it: the shelter count of the hero, and the
// link back from a shelter page.
for (const locale of locales) {
  for (const width of [1440, 390]) {
    test(`/${locale} at ${width}: the hero count and the shelter page open the map`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await page.locator(".hero-shelters").click();
      await expect(page).toHaveURL(`/${locale}#map`);
      await expect(page.locator(".map-title")).toBeInViewport();
      await expectSeen(page.locator(".map-title"));
      await page.goto(`/${locale}/shelter/paws-haven-kl`);
      await page.locator(".shelter-back").click();
      await expect(page).toHaveURL(`/${locale}#map`);
      await expect(page.locator(".map-title")).toBeInViewport();
      await expectSeen(page.locator(".map-title"));
    });
  }
}
