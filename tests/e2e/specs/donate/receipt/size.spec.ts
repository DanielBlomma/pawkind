import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { referenceOf } from "./helpers";

test.use({ viewport: { width: 320, height: 640 } });

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} at 320 CSS px the Confirm button and each link and button of the receipt are 44x44 CSS px or more`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    const confirm = page.locator("main button");
    await expect(confirm).toHaveCount(1);
    const confirmBox = await confirm.boundingBox();
    await confirm.click();
    const reference = await referenceOf(page);
    // Follow, Sponsor, Copy link, the WhatsApp, Facebook and X links, Make an account (B-119), Back to the campaign
    // and Back to Discover.
    const links = page.locator("main a, main button");
    await expect(links).toHaveCount(9);
    expect(confirmBox?.width).toBeGreaterThanOrEqual(44);
    expect(confirmBox?.height).toBeGreaterThanOrEqual(44);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      const name = await link.evaluate((element) => element.outerHTML.slice(0, 80));
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
    // The reference of 36 characters stays in the 320 CSS px page: no horizontal scroll.
    await expect(page.locator(".donate-summary")).toContainText(reference);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
