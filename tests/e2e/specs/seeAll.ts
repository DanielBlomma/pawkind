import { expect, type Page } from "@playwright/test";

/**
 * Discover shows the first 4 cards (B-96). This pushes "See all N campaigns" when the page has it, so all cards of the
 * list show. The button is disabled until the hydration, and the click waits for it.
 */
export async function seeAllCards(page: Page) {
  const button = page.locator(".list-see-all");
  if (await button.count()) await button.click();
  await expect(button).toHaveCount(0);
}
