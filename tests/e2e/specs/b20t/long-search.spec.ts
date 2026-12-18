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

test("a long search text with spaces around a name still finds the campaign, also with a filter", async ({ page }) => {
  await page.goto("/ms");
  await expect(page.locator(".browse-list > li")).toHaveCount(8);
  await page.locator(".browse-filters select").nth(0).selectOption("cat");
  await page.getByRole("searchbox").fill(`${" ".repeat(40_000)}MÍLO${" ".repeat(40_000)}`);
  await expect(page.locator(".browse-list .browse-link")).toHaveText(["Vaksin untuk Milo"]);
  await expect(page.locator(".browse-count")).toHaveText("1 kempen dijumpai");
});
