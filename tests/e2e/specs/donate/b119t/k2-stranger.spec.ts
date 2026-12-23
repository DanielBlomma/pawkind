import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { donate, texts } from "../b119/donor";

// B-119 K2 edge case: the receipt URL in another browser has no receipt and no account form, so no claim.
test("another browser cannot claim the receipt from its URL", async ({ page, browser }) => {
  const reference = await donate(page);
  await expect(page.locator(".donor-account form")).toHaveCount(1);
  const stranger = await browser.newPage();
  await stranger.goto(`/en/campaigns/milo-vaccines/donate/receipt?ref=${reference}`);
  await expect(stranger.getByRole("heading", { level: 1 })).toHaveText(texts.en.Donate.receiptNotFoundTitle);
  await expect(stranger.locator(".donor-account")).toHaveCount(0);
  await stranger.close();
});
