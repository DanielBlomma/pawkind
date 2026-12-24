import { expect } from "@playwright/test";

import { downPort, startApiAgain } from "../b20t/down";
import { locales, texts } from "../b75/shelter";
import { test } from "../consoleErrors";
import { expectError } from "./down";
import { pictures } from "./proof";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

// B-75: the map chapter shows the error state, and its Try again shows the map when the API answers again.
for (const locale of locales) {
  test(`/${locale}: the map shows the error, and Try again brings it back`, async ({ page }) => {
    const t = texts[locale];
    await page.goto(`/${locale}`);
    const map = page.locator("#map");
    await expectError(page, map, locale, t.DiscoverMap.error);
    await expect(map.locator(".map-dot, .map-row")).toHaveCount(0);
    if (locale === "en") await pictures(page, "k1-down", map);
    const server = await startApiAgain();
    try {
      await map.getByRole("button", { name: t.Browse.tryAgain }).click();
      await expect(map.locator(".map-dot")).toHaveCount(4);
      await expect(map.locator(".map-error")).toHaveCount(0);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
}
