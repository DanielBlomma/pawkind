import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { settings } from "./picture";

/** In the browser: the top and bottom of the paw and of PawKind, in the viewport. */
const brand = () =>
  [".shell-paw", ".shell-brand-name"].map((selector) => {
    const { top, bottom } = document.querySelector(selector)!.getBoundingClientRect();
    return { selector, top, bottom, height: innerHeight };
  });

// B-98 criteria 1 and 7 (B-102 type): with Larger text and Simplified view at 390 x 900 CSS px, a header page link
// opens the page at the top, so the paw and PawKind show in full. The viewport picture is before a reload.
test.use({ viewport: { width: 390, height: 900 } });

for (const locale of locales) {
  test(`in ${locale}, For shelters opens with the full brand after Larger text and Simplified view`, async ({ page }) => {
    const { Nav, Settings } = messages(locale);
    await settings(page, locale);
    await page.getByRole("checkbox", { name: Settings.largeTextLabel }).check();
    await page.getByRole("checkbox", { name: Settings.simplifiedLabel }).check();
    await page.getByRole("banner").getByRole("link", { name: Nav.shelters }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const parts = await page.evaluate(brand);
    if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/k7-scroll-${locale}-390.png` });
    for (const part of parts) {
      expect(part.top, part.selector).toBeGreaterThanOrEqual(0);
      expect(part.bottom, part.selector).toBeLessThanOrEqual(part.height);
    }
  });
}
