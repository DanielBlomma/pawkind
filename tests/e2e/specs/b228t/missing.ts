import { expect, type Page } from "@playwright/test";

import { messages, type Locale } from "../campaignText";
import { expectCampaigns, expectShelters, seeAll } from "./parts";

/** The map part has its load error and Try again, and no shelter. */
export async function expectNoShelters(page: Page, locale: Locale) {
  const map = page.locator("#map");
  const t = messages(locale);
  await seeAll(map.getByText(t.DiscoverMap.error), 1);
  await seeAll(map.getByRole("button", { name: t.Browse.tryAgain }), 1);
  await expect(map.locator(".map-row, .map-dot")).toHaveCount(0);
}

/** The story and the list have the load error, the list has Try again, and no campaign shows. */
export async function expectNoCampaigns(page: Page, locale: Locale) {
  const t = messages(locale).Browse;
  await seeAll(page.locator("#story").getByText(t.loadError), 1);
  const list = page.locator("#campaigns");
  await seeAll(list.getByText(t.loadError), 1);
  await seeAll(list.getByRole("button", { name: t.tryAgain }), 1);
  await expect(page.locator(".browse-list > li, .story-amount")).toHaveCount(0);
}

/** The API answers again: Try again of the part (#map or #campaigns) brings the shelters and the campaigns. */
export async function expectTryAgain(page: Page, locale: Locale, part: "#map" | "#campaigns") {
  await page.locator(part).getByRole("button", { name: messages(locale).Browse.tryAgain }).click();
  await expectShelters(page, locale);
  await expectCampaigns(page, locale);
}
