import { expect } from "@playwright/test";

import { downPort, startApiAgain } from "../b20t/down";
import { test } from "../consoleErrors";

// B-96 criterion 1: after an API failure, Try again also brings back the hero counts and Chapter 02, not only the
// list. Only for the API down run (B20_API_DOWN_PORT). Use --workers=1.
test.skip(!downPort, "Only for the API down run.");

test("Try again shows the hero counts, Chapter 02 and the list when the API answers again", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("#story .story-error")).toBeVisible();
  const server = await startApiAgain();
  try {
    await page.locator("#campaigns").getByRole("button", { name: "Try again" }).click();
    await expect(page.locator(".browse-list > li")).toHaveCount(4);
    await expect(page.locator("#story .story-error")).toHaveCount(0);
    await expect(page.locator("#story [data-pk-mask=featured-amount]")).toBeVisible();
    await expect(page.locator(".hero-bar [data-pk-mask=hero-campaigns]")).toBeVisible();
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
