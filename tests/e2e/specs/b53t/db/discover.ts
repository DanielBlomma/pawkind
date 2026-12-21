import { expect, type Page } from "@playwright/test";

import { seeAllCards } from "../../seeAll";

/** The amount text (.card-amount) of each campaign card on Discover, by card name. Pictures at 1280 and 390 when BEVIS_DIR is set. */
export async function raised(page: Page, name?: string) {
  await page.goto("/en");
  await seeAllCards(page);
  const cards = page.locator("#campaigns .browse-card");
  await expect(cards).toHaveCount(8);
  const names = await cards.getByRole("heading").allInnerTexts();
  const texts = await cards.locator(".card-amount").allTextContents();
  for (const width of process.env.BEVIS_DIR && name ? [1280, 390] : []) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator("#campaigns").screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png` });
  }
  return Object.fromEntries(names.map((card, i) => [card, texts[i]]));
}

/** A simulated donation through the donation flow, as the test person does it. */
export async function donate(page: Page, slug: string, animal: string, amount: string) {
  const main = page.getByRole("main");
  await page.goto(`/en/campaigns/${slug}`);
  await main.getByRole("link", { name: `Donate to ${animal}` }).click();
  const radio = main.getByRole("radio", { name: amount });
  await expect(radio).toBeEnabled();
  await radio.check();
  await main.getByRole("button", { name: "Continue to check" }).click();
  await main.getByRole("button", { name: "Confirm simulated donation" }).click();
  await expect(page).toHaveURL(new RegExp(`/campaigns/${slug}/donate/receipt\\?ref=`));
}
