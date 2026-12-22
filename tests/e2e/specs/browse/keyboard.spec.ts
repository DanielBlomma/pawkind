import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";

test("a keyboard user pushes a chip, resets with All and opens a campaign", async ({ page }) => {
  await page.goto("/en");
  const status = page.getByRole("status").filter({ hasText: /campaigns? found/ });
  await expect(status).toHaveText("8 campaigns found");
  const chip = (name: string) => page.getByRole("group", { name: "Type of help" }).getByRole("button", { name });

  await expect(chip("All")).toBeEnabled();
  // The skip link, then Tab through Discover to the chip "Rescue".
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await tabTo(page, chip("Rescue"));
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("1 campaign found for Rescue");
  await expect(chip("Rescue")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".browse-list > li")).toHaveCount(1);

  // The chip "All" is the reset.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+Tab");
  await expect(chip("All")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(status).toHaveText("8 campaigns found");
  await expect(chip("All")).toHaveAttribute("aria-pressed", "true");

  // All, Medical care, Food and care, Sterilisation, Rescue, then the link of the first card.
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  const link = page.getByRole("link", { name: "Vaccines for Milo" });
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/campaigns/milo-vaccines");
});
