import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { freshSettings, headerState } from "./headerState";

// B-98 criteria 1 and 7, B-102 T3: with Larger text and Simplified view at 390 x 900 CSS px, each header page link
// opens the page at scrollY 0 with the full paw and PawKind. On f251de2, Discover and the two "For" links left 19 px
// (en) and 49 px (ms). Each header link stays 44 x 44 CSS px or more.
test.use({ viewport: { width: 390, height: 900 } });

const links = [["brand", ""], ["discover", ""], ["shelters", "/shelters"], ["sponsors", "/sponsors"]] as const;

for (const locale of locales) {
  test(`in ${locale}, each header page link opens at the top after Larger text and Simplified view`, async ({ page }) => {
    const { Header, Nav, Settings } = messages(locale);
    for (const [key, path] of links) {
      await freshSettings(page, locale);
      await page.getByRole("checkbox", { name: Settings.largeTextLabel }).check();
      await page.getByRole("checkbox", { name: Settings.simplifiedLabel }).check();
      await page.getByRole("banner").getByRole("link", { name: key === "brand" ? Header.brand : Nav[key], exact: true }).click();
      await expect(page).toHaveURL(`/${locale}${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForTimeout(500);
      const { y, sizes } = await page.evaluate(headerState);
      expect(y, key).toBe(0);
      for (const part of [".shell-paw", ".shell-brand-name"]) {
        await expect(page.locator(part), `${key} ${part}`).toBeVisible();
        await expect(page.locator(part), `${key} ${part}`).toBeInViewport({ ratio: 1 });
      }
      for (const [name, size] of sizes) expect(size, `${key}: ${name}`).toBeGreaterThanOrEqual(44);
    }
  });
}
