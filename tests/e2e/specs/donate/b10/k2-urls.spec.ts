import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, storedReceipts, text } from "./helpers";

test("a receipt URL with the reference two times shows no receipt, also when one of them has a receipt", async ({ page }) => {
  const reference = await confirm20(page, "en");
  const other = "00000000-0000-4000-8000-000000000000";

  for (const query of [`?ref=${reference}&ref=${other}`, `?ref=${other}&ref=${reference}`]) {
    await page.goto(`/en/campaigns/milo-vaccines/donate/receipt${query}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
    await expect(page.locator(".donate-summary")).toHaveCount(0);
    expect(await storedReceipts(page)).toEqual([expect.objectContaining({ reference })]);
  }
});

for (const query of ["", "?ref="]) {
  test(`the receipt URL with "${query}" shows no receipt and makes none`, async ({ page }) => {
    await page.goto(`/en/campaigns/milo-vaccines/donate/receipt${query}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
    expect(await storedReceipts(page)).toHaveLength(0);
  });
}
