import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { downPort, startApiAgain } from "./down";

test.skip(!downPort, "Only for the API down run.");
test.describe.configure({ mode: "serial" });

test("Try again on the browse page shows the campaigns when the API answers again", async ({ page }) => {
  await page.goto("/ms");
  await expect(page.locator(".browse-count")).toHaveText("Maaf, kami tidak dapat menunjukkan kempen sekarang.");

  const server = await startApiAgain();
  try {
    await page.locator("#campaigns").getByRole("button", { name: "Cuba lagi" }).click();
    // Discover shows the first 4 cards and "See all" (B-96).
    await expect(page.locator(".browse-list > li")).toHaveCount(4);
    await expect(page.locator(".browse-count")).toHaveText("8 kempen dijumpai");
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("Try again on the campaign page shows the campaign and its title when the API answers again", async ({ page }) => {
  await page.goto("/en/campaigns/milo-vaccines");
  await expect(page).toHaveTitle("Sorry, we cannot show this campaign now – PawKind demo");

  const server = await startApiAgain();
  try {
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vaccines for Milo");
    await expect(page).toHaveTitle("Vaccines for Milo – PawKind demo");
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
