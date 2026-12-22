import { expect, type Page } from "@playwright/test";

import { cardAmountText } from "../../campaignText";

/** The Milo card on Discover with its raised amount, with a picture at 1280 and 390 CSS px when BEVIS_DIR is set. */
export async function milo(page: Page, raised: number, name: string) {
  await page.goto("/en");
  const card = page.locator(".browse-card").filter({ hasText: "Vaccines for Milo" });
  await expect(card.locator(".card-amount")).toHaveText(cardAmountText("en", raised, 500));
  for (const width of process.env.BEVIS_DIR ? [1280, 390] : []) {
    await page.setViewportSize({ width, height: 900 });
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png` });
  }
}

/** Opens the review page and pushes Confirm, as the test person does. */
export async function confirm(page: Page, flow: string, query: string, done: RegExp) {
  await page.goto(`${flow}/review${query}`);
  await page.getByRole("button", { name: /^(I have paid \(simulated\)|Confirm simulated sponsorship)$/ }).click();
  await expect(page).toHaveURL(done);
}
