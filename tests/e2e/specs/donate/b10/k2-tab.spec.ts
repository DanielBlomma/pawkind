import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { confirm20, storedReceipts, text } from "./helpers";

test("a direct open of the receipt URL in a new tab shows no receipt and makes none", async ({ page, context }) => {
  const reference = await confirm20(page, "en");

  const other = await context.newPage();
  await other.goto(`/en/campaigns/milo-vaccines/donate/receipt?ref=${reference}`);
  await expect(other.getByRole("heading", { level: 1 })).toHaveText(text.en.notFound);
  await expect(other.locator(".donate-summary")).toHaveCount(0);
  await expect(other.getByRole("main").getByRole("link", { name: text.en.backToCampaign })).toHaveAttribute("href", "/en/campaigns/milo-vaccines");
  await expect(other.getByRole("main").getByRole("link", { name: text.en.discover })).toHaveAttribute("href", "/en");
  expect(await storedReceipts(other)).toHaveLength(0);
  expect(await storedReceipts(page)).toHaveLength(1);
});
