import { expect, type Page } from "@playwright/test";

import { seedAgain } from "../../b20t/db";
import { input } from "../../b16/input";
import { messages } from "../../campaignText";
import { test } from "../../consoleErrors";
import { giveToCoco, openCoco } from "./give";

/** A proof picture (the receipt, or the list of Discover), only with BEVIS_DIR. */
const shot = async (page: Page, name: string, list = false) => {
  const path = `${process.env.BEVIS_DIR}/${name}`;
  if (process.env.BEVIS_DIR) await (list ? page.locator("#campaigns").screenshot({ path }) : page.screenshot({ path, fullPage: true }));
};

// B-96 criterion 4: the donation journey from Discover in en (keyboard, 1280) and ms (touch, 390). Coco is at its
// target (RM 400 of RM 400). A campaign does not close at its target (#2827): two gifts of RM 20 give RM 440.
// Project "donations": it records donations, and the demo data is reset after each test.
test.afterEach(seedAgain);

const runs = [
  { locale: "en", width: 1280, touch: false },
  { locale: "ms", width: 390, touch: true },
] as const;

for (const { locale, width, touch } of runs) {
  test.describe(`/${locale} at ${width}`, () => {
    test.use({ viewport: { width, height: 900 }, hasTouch: touch });

    test("two donations to a campaign at its target, from Discover", async ({ page }) => {
      const use = input(page, touch);
      const t = messages(locale);
      await page.goto(`/${locale}`);
      await expect(page.locator("#how li").nth(1).locator("p")).toHaveText(t.Discover.step2Text);
      const first = await giveToCoco(page, use, locale, 400);
      const second = await giveToCoco(page, use, locale, 420);
      expect(second).not.toBe(first);
      await shot(page, `k4-receipt-${width}.png`);
      await openCoco(page, use, locale, 440);
      await page.goBack();
      await expect(page.locator(".browse-list > li").filter({ hasText: "Coco" })).toBeVisible();
      await shot(page, `k4-${width}.png`, true);
    });
  });
}
