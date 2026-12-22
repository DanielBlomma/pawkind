import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { colours, expectedColours } from "./colours";
import { combos, nameOf, picture, settings } from "./picture";

async function highContrast(page: Page, locale: "en" | "ms") {
  const { Header } = messages(locale);
  await settings(page, locale);
  await page.getByRole("main").getByRole("combobox", { name: Header.theme }).selectOption(Header.themeHighContrast);
}

// The proof pictures of B-98 criteria 4, 6 and 7, each with its check.
for (const [locale, width] of combos) {
  test.describe(`${locale} at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("k4: a campaign in high contrast after a reload", async ({ page }) => {
      await highContrast(page, locale);
      await page.goto(`/${locale}/campaigns/milo-vaccines`);
      await page.reload();
      expect(await colours(page)).toEqual(expectedColours("high-contrast"));
      await picture(page, nameOf(4, locale, width));
    });

    test("k6: Help in high contrast, no serious axe issue", async ({ page }) => {
      await highContrast(page, locale);
      await page.goto(`/${locale}/help`);
      expect(await seriousAxeTargets(page)).toEqual([]);
      await picture(page, nameOf(6, locale, width));
    });

    test("k7: For shelters with Larger text and Simplified view", async ({ page }) => {
      const { Nav, Settings } = messages(locale);
      await settings(page, locale);
      await page.getByRole("checkbox", { name: Settings.largeTextLabel }).check();
      await page.getByRole("checkbox", { name: Settings.simplifiedLabel }).check();
      await page.getByRole("banner").getByRole("link", { name: Nav.shelters }).click();
      await expect(page).toHaveURL(`/${locale}/shelters`);
      await picture(page, nameOf(7, locale, width));
    });
  });
}
