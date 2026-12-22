import { expect, type Page } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

// B-102 error case of criterion 4: at 1280 CSS px, the browser Back button after a footer link opens the old page
// again at its old scroll position. The new page started at the top.
test.use({ viewport: { width: 1280, height: 900 } });

for (const locale of locales) {
  const other = locale === "en" ? "ms" : "en";
  for (const to of ["help", "settings", "language"] as const) {
    test(`Back after the footer link ${to} on /${locale} restores the old position`, async ({ page }) => {
      const { Nav, Languages } = messages(locale);
      await page.goto(`/${locale}`);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const before = await scrollY(page);
      expect(before).toBeGreaterThan(0);
      const name = to === "language" ? Languages[other] : Nav[to];
      await page.getByRole("contentinfo").getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(to === "language" ? `/${other}` : `/${locale}/${to}`);
      await expect.poll(() => scrollY(page)).toBe(0);
      await page.goBack();
      await expect(page).toHaveURL(`/${locale}`);
      await expect.poll(() => scrollY(page)).toBe(before);
      await page.waitForTimeout(500);
      expect(await scrollY(page)).toBe(before);
    });
  }
}
