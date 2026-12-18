import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// A very long search text finds no campaign. It is not an error of the service (main showed "No campaigns found").
for (const text of ["%".repeat(70_000), "x".repeat(100_000)]) {
  test(`a search of ${text.length} "${text[0]}" characters shows "No campaigns found"`, async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".browse-list > li")).toHaveCount(8);
    await page.getByRole("searchbox").fill(text);
    await expect(page.locator(".browse-list > li")).toHaveCount(0);
    await expect(page.locator(".browse-count")).toHaveText("No campaigns found");
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
  });
}
