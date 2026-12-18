import { expect } from "@playwright/test";

import { row } from "../b16/row";
import { test } from "../consoleErrors";
import { recordsOfAmount } from "./db";
import { locales, newAmount, texts, uuid } from "./texts";

// B-31 criteria 4 and 5: one Confirm makes one simulated record in the API, and the pages keep their labels.
for (const locale of locales) {
  test(`/${locale}: one Confirm makes one record, Simulated shows, and a reload or Back makes no second record`, async ({ page }) => {
    const t = texts[locale];
    const amount = newAmount();
    const query = `campaigns=milo-vaccines,bella-leg-surgery&amount=${amount}`;
    await page.goto(`/${locale}/sponsors?${query}`);
    await page.goto(`/${locale}/sponsors/review?${query}`);
    await page.getByRole("button", { name: t.confirm }).click();

    await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
    const reference = new URL(page.url()).searchParams.get("ref")!;
    expect(recordsOfAmount(amount)).toEqual([{ reference, amount, campaignIds: ["milo-vaccines", "bella-leg-surgery"] }]);
    await expect(page.locator(".donate-notice")).toContainText(t.simulatedLabel);
    await expect(row(page, t.payment)).toHaveText(t.simulatedLabel);

    await page.reload();
    await expect(row(page, t.payment)).toHaveText(t.simulatedLabel);
    await page.goBack();
    await expect(page).toHaveURL(`/${locale}/sponsors?${query}`);
    await page.goto(`/${locale}/sponsors/confirmation?ref=${reference}`);
    await page.getByRole("link", { name: t.openDashboard }).click();
    await expect(page.getByText(t.illustrativeLabel)).toBeVisible();
    expect(recordsOfAmount(amount)).toHaveLength(1);
  });
}
