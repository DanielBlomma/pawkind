import { expect } from "@playwright/test";

import { current } from "../b98/current";
import { smallTargets } from "../b51t/targets";
import { sharedTargets } from "../b92/sharedTargets";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { combos, nameOf, picture } from "./picture";

// The proof pictures of B-98 criteria 1, 2 and 3, each with its check, in en and ms at 1280 and 390 CSS px.
for (const [locale, width] of combos) {
  test.describe(`${locale} at ${width} CSS px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("k1: the header of For shelters", async ({ page }) => {
      await page.goto(`/${locale}/shelters`);
      await expect(page.getByRole("banner")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${nameOf(1, locale, width)}.png` });
    });

    test("k2: the footer Settings link opens Settings with aria-current", async ({ page }) => {
      const { Nav, Languages, LanguagesShort } = messages(locale);
      await page.goto(`/${locale}/help`);
      await page.getByRole("contentinfo").getByRole("link", { name: Nav.settings, exact: true }).click();
      await expect(page).toHaveURL(`/${locale}/settings`);
      expect(await current(page)).toEqual([Nav.settings, `${LanguagesShort[locale]} ${Languages[locale]}`].sort());
      await picture(page, nameOf(2, locale, width));
    });

    test("k3: the 44 px targets of the header and the footer (dashed lines)", async ({ page }) => {
      await page.goto(`/${locale}/help`);
      expect(await page.evaluate(smallTargets)).toEqual([]);
      expect(await page.evaluate(sharedTargets)).toEqual([]);
      await page.addStyleTag({ content: "header a, footer a { outline: 2px dashed #d0008f !important; outline-offset: -2px; }" });
      await picture(page, nameOf(3, locale, width));
    });
  });
}
