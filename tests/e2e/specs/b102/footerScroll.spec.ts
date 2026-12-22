import { expect, type Page } from "@playwright/test";

import { mainPages } from "../b98/mainPages";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

// B-102 criterion 4: at 1280 CSS px, a footer page link opens the new page at the top (scrollY 0). Settings is only
// 15 px higher than the window, so without the B-98 scroll reset a long page left it at its last 15 px.
for (const locale of locales) {
  for (const from of mainPages) {
    for (const to of ["help", "settings"] as const) {
      test(`at 1280 CSS px, the footer link to ${to} on /${locale}${from} opens the page at the top`, async ({ page }) => {
        const { Nav } = messages(locale);
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(`/${locale}${from}`);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.getByRole("contentinfo").getByRole("link", { name: Nav[to], exact: true }).click();
        await expect(page).toHaveURL(`/${locale}/${to}`);
        await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
        await expect.poll(() => scrollY(page)).toBe(0);
        await page.waitForTimeout(500);
        expect(await scrollY(page)).toBe(0);
      });
    }
  }
}
