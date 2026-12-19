import { expect, test } from "@playwright/test";

import { tabTo } from "../donate/journey/steps";

test("a keyboard user searches, filters, clears and opens a campaign", async ({ page }) => {
  await page.goto("/en");
  const status = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(status).toHaveText("8 campaigns found");

  // The skip link, then Tab through Discover to the search field.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const search = page.getByRole("searchbox", { name: "Search campaigns" });
  await tabTo(page, search);
  await expect(search).toBeFocused();

  await page.keyboard.type("zebra");
  await expect(status).toHaveText("No campaigns found");
  await expect(page.getByText("No campaign matches your search and filters.")).toBeVisible();
  await expect(page.locator(".browse-list > li")).toHaveCount(0);

  // Search field, Animal, Location, Type of help, then the clear button.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Clear search and filters" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("8 campaigns found");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");

  // A native select changes with the arrow keys.
  await page.keyboard.press("Tab");
  const species = page.getByRole("combobox", { name: "Animal" });
  await expect(species).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(species).toHaveValue("cat");
  await expect(status).toHaveText("3 campaigns found");

  // Location, Type of help, the clear button, then the link of the first card.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  const link = page.getByRole("link", { name: "Vaccines for Milo" });
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines");
});
