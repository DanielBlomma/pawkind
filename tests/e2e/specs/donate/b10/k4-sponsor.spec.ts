import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, storedReceipts, text } from "./helpers";

for (const locale of ["en", "ms"] as const) {
  test(`/${locale} Sponsor opens a page that takes no money, with a link back to the campaign`, async ({ page }) => {
    await confirm20(page, locale);
    const t = text[locale];
    await page.getByRole("main").getByRole("link", { name: t.sponsor, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/sponsor`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.sponsorTitle);
    await expect(page.getByText(t.sponsorLater)).toBeVisible();
    await expect(page.locator("main").locator("form, input, select, textarea, button")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText("RM");
    await page.getByRole("main").getByRole("link", { name: t.backToCampaign }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines`);
    expect(await storedReceipts(page)).toHaveLength(1);
  });
}
