import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { expectEffect, shell } from "./effect";

// B-98 criterion 7: the Larger text and Simplified view checkboxes on Settings change the new header and footer, and
// the change stays on another page and after a reload.
for (const width of [1280, 390]) {
  for (const locale of locales) {
    test(`at ${width} CSS px in ${locale}, Larger text and Simplified view change the shell`, async ({ page }) => {
      const { Nav, Settings } = messages(locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/settings`);
      await page.waitForLoadState("networkidle");
      const { sizes } = await shell(page);
      await page.getByRole("checkbox", { name: Settings.largeTextLabel }).check();
      await page.getByRole("checkbox", { name: Settings.simplifiedLabel }).check();
      await expectEffect(page, sizes);
      await page.getByRole("banner").getByRole("link", { name: Nav.sponsors }).click();
      await expect(page).toHaveURL(`/${locale}/sponsors`);
      await expectEffect(page, sizes);
      await page.reload();
      await expectEffect(page, sizes);
    });
  }
}
