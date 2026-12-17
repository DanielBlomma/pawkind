import { expect, test } from "@playwright/test";

import { card, expectDonations, locales, messages, published, sum } from "./b14";

// B-14 K3: the shelter cannot type the raised amount, and the amount is the sum of the recorded donations.
for (const locale of locales) {
  const text = messages[locale].Shelter;

  test(`${locale}: each published campaign shows its demo donations and the raised amount as text, with no control`, async ({ page }) => {
    await page.goto(`/${locale}/shelters`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.title);
    expect(text.donationsTitle).toMatch(/demo/i);
    await expectDonations(page, locale);
    // The old raised amounts stay: Milo RM 120, Putih RM 0 (no donations) and Max RM 210.
    expect([sum("milo-vaccines"), sum("putih-food"), sum("max-sterilisation")]).toEqual([120, 0, 210]);
    for (const campaign of published) {
      await expect(card(page, campaign.name[locale]).getByText(text.raisedHint)).toBeVisible();
    }
    // The cards have no field, button or editable text, so the shelter cannot type the amount.
    await expect(page.locator("main li").locator("input, select, textarea, button, [contenteditable]")).toHaveCount(0);
    // Only the published cards have a table.
    await expect(page.locator("main li table")).toHaveCount(published.length);
  });
}
