import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { downPort, startApiAgain } from "./down";

test.skip(!downPort, "Only the API down run (B20_API_DOWN_PORT) runs this file.");

test("Try again shows the campaigns and the campaign when the API answers again", async ({ page, context }) => {
  await page.goto("/ms");
  await expect(page.locator(".browse-count")).toHaveText("Maaf, kami tidak dapat menunjukkan kempen sekarang.");
  const campaign = await context.newPage();
  await campaign.goto("/en/campaigns/milo-vaccines");
  await expect(campaign).toHaveTitle("Sorry, we cannot show this campaign now – PawKind demo");

  const server = await startApiAgain();
  try {
    await page.getByRole("button", { name: "Cuba lagi" }).click();
    await expect(page.locator(".browse-list > li")).toHaveCount(8);
    await expect(page.locator(".browse-count")).toHaveText("8 kempen dijumpai");
    await campaign.getByRole("link", { name: "Try again" }).click();
    await expect(campaign.getByRole("heading", { level: 1 })).toHaveText("Vaccines for Milo");
    await expect(campaign).toHaveTitle("Vaccines for Milo – PawKind demo");
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
