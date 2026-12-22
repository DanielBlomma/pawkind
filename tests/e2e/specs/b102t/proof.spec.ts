import { expect } from "@playwright/test";

import { combos, nameOf, picture } from "../b98t/picture";
import { headerLines } from "../b102/headerLines";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { enMiddle, header, line, view } from "./proofParts";

// The B-102 proof pictures k1 to k5, in en and ms at 1280 and 390 CSS px.
for (const [locale, width] of combos) {
  test.describe(`${locale} at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });

    test("k1 to k3: Help, the Donate baseline, the EN middle", async ({ page }) => {
      const { Help } = messages(locale);
      await page.goto(`/${locale}/help`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByRole("heading", { name: Help.themeTitle })).toBeVisible();
      await picture(page, nameOf(1, locale, width));
      await line(page, (await page.evaluate(headerLines)).donate.baseline - 0.5);
      await header(page, nameOf(2, locale, width));
      await line(page, (await page.evaluate(enMiddle)) - 0.5);
      await header(page, nameOf(3, locale, width));
    });

    test("k4 and k5: Settings after a footer link, the targets", async ({ page }) => {
      const { Nav } = messages(locale);
      await page.goto(`/${locale}/help`);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.getByRole("contentinfo").getByRole("link", { name: Nav.settings, exact: true }).click();
      await expect(page).toHaveURL(`/${locale}/settings`);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      await view(page, nameOf(4, locale, width));
      await page.addStyleTag({ content: "header a, footer a { outline: 2px dashed #d0008f !important; outline-offset: -2px; }" });
      await picture(page, nameOf(5, locale, width));
    });
  });
}
