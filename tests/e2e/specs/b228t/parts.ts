import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { messages, type Locale } from "../campaignText";

const four = { en: "Four shelters.", ms: "Empat pusat perlindungan." };
const eight = { en: "8 campaigns found", ms: "8 kempen dijumpai" };

/** The user sees each of the items, and there are count items. */
export async function seeAll(items: Locator, count: number) {
  await expect(items).toHaveCount(count);
  for (const item of await items.all()) {
    await item.scrollIntoViewIfNeeded();
    await expectSeen(item);
  }
}

/** The map part has the count, the four seed shelters and the card of the selected shelter with its link. */
export async function expectShelters(page: Page, locale: Locale) {
  const map = page.locator("#map");
  await expect(map.locator('[data-pk-mask="map-count"]')).toHaveText(four[locale]);
  await seeAll(map.locator(".map-dot"), 4);
  await seeAll(map.locator(".map-row"), 4);
  await seeAll(map.locator(".map-card-label, .map-card-name, .map-card-link"), 3);
  await expect(map.getByText(messages(locale).DiscoverMap.error)).toHaveCount(0);
}

/** The story has the amount of Milo, and the list has its four cards and the count. */
export async function expectCampaigns(page: Page, locale: Locale) {
  await seeAll(page.locator("#story .story-amount"), 1);
  await seeAll(page.locator(".browse-list > li"), 4);
  await expect(page.locator(".browse-count")).toHaveText(eight[locale]);
  await expect(page.getByText(messages(locale).Browse.loadError)).toHaveCount(0);
}
