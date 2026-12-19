import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// K1 edge cases (B-59): the old search controls are not on Discover, and the sponsor page keeps its select.
test("K1 Discover has no search field, no select and no clear button", async ({ page }) => {
  await page.goto("/en");
  const main = page.getByRole("main");
  await expect(main.getByRole("group", { name: "Type of help" }).getByRole("button")).toHaveCount(5);
  await expect(main.getByRole("searchbox")).toHaveCount(0);
  await expect(main.getByRole("textbox")).toHaveCount(0);
  await expect(main.getByRole("combobox")).toHaveCount(0);
  await expect(main.getByRole("button", { name: /clear/i })).toHaveCount(0);
  await expect(main.getByText(/search/i)).toHaveCount(0);
});

test("K1 the sponsor discovery page still has the select Type of help", async ({ page }) => {
  await page.goto("/en/sponsors");
  await expect(page.getByRole("main").getByRole("combobox", { name: "Type of help" })).toBeVisible();
});

test.describe("before hydration", () => {
  test.use({ javaScriptEnabled: false });

  test("K1 the chips are disabled until the page scripts run", async ({ page }) => {
    await page.goto("/en");
    const chips = page.getByRole("group", { name: "Type of help" }).getByRole("button");
    await expect(chips).toHaveCount(5);
    for (const chip of await chips.all()) await expect(chip).toBeDisabled();
  });
});
