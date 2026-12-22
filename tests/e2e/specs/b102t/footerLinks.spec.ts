import { expect, type Page } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

// B-102 criterion 4, the third footer link and a long campaign page: at 1280 CSS px, after a scroll to the bottom,
// each footer link (Help, Settings and the other language) opens the new page at the top (scrollY 0).
test.use({ viewport: { width: 1280, height: 900 } });

for (const locale of locales) {
  const other = locale === "en" ? "ms" : "en";
  for (const from of ["", "/campaigns/milo-vaccines"]) {
    for (const to of ["help", "settings", "language"] as const) {
      test(`the footer link ${to} on /${locale}${from} opens the page at the top`, async ({ page }) => {
        const { Nav, Languages } = messages(locale);
        await page.goto(`/${locale}${from}`);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        expect(await scrollY(page)).toBeGreaterThan(0);
        const name = to === "language" ? Languages[other] : Nav[to];
        await page.getByRole("contentinfo").getByRole("link", { name, exact: true }).click();
        await expect(page).toHaveURL(to === "language" ? `/${other}${from}` : `/${locale}/${to}`);
        await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
        await expect.poll(() => scrollY(page)).toBe(0);
        await page.waitForTimeout(500);
        expect(await scrollY(page)).toBe(0);
      });
    }
  }
}
