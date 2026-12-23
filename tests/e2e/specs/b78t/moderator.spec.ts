import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { locales } from "../b19/login";
import { logInModerator } from "../b26/moderator";
import { test } from "../consoleErrors";
import { setTheme, themes } from "../themes";
import { noSeriousAxeIssue } from "./axe";
import { differences } from "./compare";
import { reference } from "./discover";
import { looks } from "./looks";
import { content } from "./moderatorContent";

/** The moderator pages with their content after login: the queue and the two audit histories (B-78 criteria 2 to 4). */
const pages = ["/moderation", "/moderation/shelters/paws-haven-kl", "/moderation/campaigns/milo-vaccines"];

for (const locale of locales) {
  test(`${locale}: the moderator pages after login have the look of Discover, pass axe and fit 320 CSS px`, async ({ page }) => {
    const ref = await reference(page, locale);
    await logInModerator(page, locale);
    for (const path of pages) {
      await page.goto(`/${locale}${path}`);
      await expect(content(page, locale, path)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect.soft(differences(await page.evaluate(looks, "main"), ref), path).toEqual([]);
      if (path === "/moderation") await proof(page, locale === "en" ? "k2-moderator" : "k2-moderator-ms");
      await noSeriousAxeIssue(page);
      // The axe check ends in the last theme and saves it. The next page starts in the default theme again.
      await setTheme(page, themes[0]);
      await page.setViewportSize({ width: 320, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
  });
}
