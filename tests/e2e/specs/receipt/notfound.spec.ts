import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

test.describe("404", () => {
  test.use({ document404: true });

  test("/en/campaigns/no-such-campaign/sponsor gives 404", async ({ page }) => {
    const response = await page.goto("/en/campaigns/no-such-campaign/sponsor");
    expect(response?.status()).toBe(404);
  });

  test("/en/campaigns/no-such-campaign/donate/receipt gives 404", async ({ page }) => {
    const response = await page.goto("/en/campaigns/no-such-campaign/donate/receipt?ref=SIM-NONE-NONE");
    expect(response?.status()).toBe(404);
  });
});

test("an unknown reference says that the receipt is not found and makes no receipt", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines/donate/receipt?ref=00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We cannot find this receipt");
  const back = page.getByRole("link", { name: "Back to the campaign" });
  await expect(back).toHaveAttribute("href", "/en/campaigns/milo-vaccines");
  expect(await page.evaluate(() => sessionStorage.getItem("pawkind-receipts"))).toBeNull();
});
