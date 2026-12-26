import { expect } from "@playwright/test";

import { downPort, startApiAgain } from "../b20t/down";
import { locales, texts } from "../b75/shelter";
import { test } from "../consoleErrors";
import { widths } from "../theme/themeSteps";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

// B-190 error case: the shelter page shows its error and no bar. The same locator finds the bars after Try again.
for (const locale of locales) {
  for (const width of widths) {
    test(`/${locale} at ${width}: the shelter page shows the error and no bar when the API does not answer`, async ({ page }) => {
      const t = texts[locale];
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelter/paws-haven-kl`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.ShelterPage.loadErrorTitle);
      await expect(page.getByRole("status").filter({ hasText: t.Browse.loadError })).toBeVisible();
      const bars = page.locator(".card-bar, .campaign-bar, .map-entry-bar, .card-percent");
      await expect(bars).toHaveCount(0);
      const server = await startApiAgain();
      try {
        await page.getByRole("button", { name: t.Browse.tryAgain }).click();
        await expect(page.locator('[data-campaign="milo-vaccines"] .card-bar')).toBeVisible();
        expect(await bars.count()).toBeGreaterThan(0);
      } finally {
        server.closeAllConnections();
        server.close();
      }
    });
  }
}
