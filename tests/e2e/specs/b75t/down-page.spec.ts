import { expect } from "@playwright/test";

import { downPort, startApiAgain } from "../b20t/down";
import { locales, texts } from "../b75/shelter";
import { test } from "../consoleErrors";
import { expectError } from "./down";
import { pictures } from "./proof";

// The API does not answer: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

// B-75: the shelter page shows the error state, and Try again shows the page when the API answers again.
for (const locale of locales) {
  test(`/${locale}: the shelter page shows the error, and Try again brings it back`, async ({ page }) => {
    const t = texts[locale];
    await page.goto(`/${locale}/shelter/paws-haven-kl`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.ShelterPage.loadErrorTitle);
    await expectError(page, page.getByRole("main"), locale, t.Browse.loadError);
    if (locale === "en") await pictures(page, "k2-down");
    const server = await startApiAgain();
    try {
      await page.getByRole("button", { name: t.Browse.tryAgain }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Paws Haven KL");
      await expect(page.locator("#team .team-name").first()).toBeVisible();
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
}
