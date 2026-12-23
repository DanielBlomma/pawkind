import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { downPort } from "../b20t/down";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { setTheme, themes } from "../themes";

// B-96 criteria 1 and 4 when the API does not answer: the hero bar has no counts, Chapter 01 and the list show the
// same clear error, Try again is 44x44, and axe finds no critical or serious issue.
// Only for the API down run: API_URL of the web app is the closed port B20_API_DOWN_PORT. Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`/${locale} at ${width}: Chapter 01 and the list show the error`, async ({ page }) => {
      const t = messages(locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await expect(page.locator(".hero-bar [data-pk-mask]")).toHaveCount(0);
      await expect(page.locator("#story .story-error")).toHaveText(t.Browse.loadError);
      await expect(page.locator("#story [data-pk-mask]")).toHaveCount(0);
      await expect(page.locator(".browse-count")).toHaveText(t.Browse.loadError);
      await expect(page.locator(".browse-list > li")).toHaveCount(0);
      const box = await page.locator("#campaigns").getByRole("button", { name: t.Browse.tryAgain }).boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
      for (const theme of themes) {
        await setTheme(page, theme);
        expect.soft(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
