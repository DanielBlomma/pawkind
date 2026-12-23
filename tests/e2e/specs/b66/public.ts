import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The card of the campaign on Discover, after "See all" when the list has more cards. */
export async function discoverCard(page: Page, locale: Loc, id: string) {
  await page.goto(`/${locale}`);
  const all = page.locator(".list-see-all");
  await expect(page.locator(".browse-list")).toHaveAttribute("data-hydrated", "true");
  if (await all.count()) await all.click();
  return page.locator(`li.browse-card[data-campaign="${id}"]`);
}

/** The image of the locator is the photo of the shelter: it loads through the forward route of the web (B-66). */
export async function expectPhoto(image: ReturnType<Page["locator"]>, id: string) {
  await expect(image).toHaveAttribute("src", new RegExp(`^/api/campaigns/${id}/photos/[^/]+$`));
  // A card low on Discover loads its photo only when a user scrolls to it.
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
}

/** Opens the card of the campaign on Discover and its page: the name, the place and the photo (B-66). */
export async function openFromDiscover(page: Page, locale: Loc, id: string, name: string) {
  const card = await discoverCard(page, locale, id);
  await expect(card.locator(".card-meta")).toContainText(texts[locale].Locations.selangor);
  await expectPhoto(card.locator("img"), id);
  await card.getByRole("link", { name }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expectPhoto(page.locator("img.campaign-image"), id);
  await expect(page.getByRole("main")).toContainText(texts[locale].Locations.selangor);
}

/** Fills the {key} values of a message. */
export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
