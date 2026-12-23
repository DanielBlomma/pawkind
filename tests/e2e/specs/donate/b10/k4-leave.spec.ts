import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, storedReceipts, text } from "./helpers";

// K4: Follow and Sponsor are optional, and the donor can leave the flow without them.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale} the donor leaves the receipt with Back to Discover without Follow or Sponsor`, async ({ page }) => {
    await confirm20(page, locale);
    const t = text[locale];
    await expect(page.getByRole("heading", { level: 2, name: t.nextTitle })).toBeVisible();
    await expect(page.getByRole("button", { name: t.follow })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("main").getByRole("link", { name: t.sponsor, exact: true })).toHaveAttribute("href", `/${locale}/campaigns/milo-vaccines/sponsor`);
    // No required field on the receipt. The donor account fields (B-119) are optional.
    await expect(page.locator("main").locator("[required], [aria-required='true']")).toHaveCount(0);

    await page.getByRole("main").getByRole("link", { name: t.discover }).click();
    await expect(page).toHaveURL(`/${locale}`);
    expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();
    expect(await storedReceipts(page)).toHaveLength(1);
  });
}

test("the donor leaves the receipt with the Discover link of the header", async ({ page }) => {
  await confirm20(page, "en");
  await page.getByRole("navigation").getByRole("link", { name: "Discover", exact: true }).click();
  await expect(page).toHaveURL("/en");
  expect(await page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBeNull();
});
