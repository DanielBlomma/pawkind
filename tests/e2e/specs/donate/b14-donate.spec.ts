import { expect } from "@playwright/test";

import { formatMoney } from "../../../../apps/web/lib/money";
import { card, expectDonations, locales, messages, published } from "../b14";
import { progressText } from "../campaignText";
import { test } from "../consoleErrors";
import { raisedOnPage } from "./journey/steps";
import { receiptRef } from "./steps";

// B-14 K3 with decision #2469: a simulated donation adds to the public raised amount of the API. The shelter
// dashboard keeps its fixed list of demo donations.
for (const locale of locales) {
  const text = messages[locale];
  const milo = published.find((campaign) => campaign.id === "milo-vaccines")!;

  test(`${locale}: a simulated donation adds to the public raised amount and does not change the dashboard list`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const before = await raisedOnPage(page);
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    await page.getByRole("button", { name: text.Donate.confirm }).click();
    await receiptRef(page);

    await page.goto(`/${locale}/shelters`);
    await expectDonations(page, locale);
    await expect(card(page, milo.name[locale]).locator("tfoot td")).toHaveText(formatMoney(120, locale));

    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    expect(await raisedOnPage(page)).toBe(before + 20);
    const progress = progressText(locale, before + 20, 500);
    await expect(page.getByRole("main").getByText(progress, { exact: true })).toBeVisible();
  });
}
