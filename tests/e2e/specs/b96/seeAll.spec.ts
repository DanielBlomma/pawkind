import { expect } from "@playwright/test";

import { tabTo } from "../donate/journey/steps";
import { test } from "../consoleErrors";

// B-96: Discover shows the first 4 cards. A keyboard user opens all cards with "See all", and the focus goes to the
// link of the first new card. The count in the live region stays the count of the full list.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: See all shows all cards and moves the focus to card 5, with the keyboard only`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const cards = page.locator(".browse-list > li");
    const button = page.getByRole("button", { name: locale === "en" ? "See all 8 campaigns" : "Lihat semua 8 kempen" });
    await expect(cards).toHaveCount(4);
    await expect(page.locator(".browse-count")).toHaveText(locale === "en" ? "8 campaigns found" : "8 kempen dijumpai");
    await expect(button).toBeEnabled();
    await tabTo(page, button);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(8);
    await expect(button).toHaveCount(0);
    await expect(cards.nth(4).getByRole("link")).toBeFocused();
  });
}
