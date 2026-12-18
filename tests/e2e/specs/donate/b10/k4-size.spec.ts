import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirmButton, receiptReference, row, text } from "./helpers";

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} at 390 CSS px, Confirm, Follow, Sponsor and the two links back are 44x44 CSS px or more`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    const t = text[locale];
    const confirmBox = await confirmButton(page, locale).boundingBox();
    await confirmButton(page, locale).click();
    await receiptReference(page, locale);
    const main = page.getByRole("main");
    const boxes = [
      ["confirm", confirmBox],
      ["follow", await main.getByRole("button", { name: t.follow }).boundingBox()],
      ["sponsor", await main.getByRole("link", { name: t.sponsor, exact: true }).boundingBox()],
      ["campaign", await main.getByRole("link", { name: t.backToCampaign }).boundingBox()],
      ["discover", await main.getByRole("link", { name: t.discover }).boundingBox()],
    ] as const;
    for (const [name, box] of boxes) {
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
    // No horizontal scroll, and the receipt content is visible.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    for (const term of [t.reference, t.amount, t.campaign, t.date, t.payment]) await expect(row(page, term)).toBeVisible();
  });
}
