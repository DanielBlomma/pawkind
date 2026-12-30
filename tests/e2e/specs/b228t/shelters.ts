import { expect, type Page } from "@playwright/test";

import { seed } from "../b75map/map";
import { messages, type Locale } from "../campaignText";
import { seeAll, seeTexts, tryAgain } from "./seen";

const count = { en: "Four shelters.", ms: "Empat pusat perlindungan." };
const places = ["penang", "selangor", "kuala-lumpur", "johor"];

/** The map part has the map, the count, the four seed shelters and the card of Paws Haven KL with its link. */
export async function expectShelters(page: Page, locale: Locale) {
  const t = messages(locale);
  const map = page.locator("#map");
  await seeAll(map.locator(".map-drawing svg"), 1);
  await seeTexts(map.locator('[data-pk-mask="map-count"]'), [count[locale]]);
  await seeAll(map.locator(".map-dot"), 4);
  await seeTexts(map.locator(".map-row-name"), seed.map(({ name }) => name));
  await seeTexts(map.locator(".map-row-place"), places.map((place) => t.Locations[place]));

  const card = map.locator(".map-card");
  await seeTexts(card.locator(".map-card-label"), [t.Locations["kuala-lumpur"]]);
  await seeTexts(card.getByRole("heading"), ["Paws Haven KL"]);
  const link = card.getByRole("link", { name: t.DiscoverMap.visit });
  await seeAll(link, 1);
  await expect(link).toHaveAttribute("href", `/${locale}/shelter/paws-haven-kl`);
  await expect(map.getByText(t.DiscoverMap.error)).toHaveCount(0);
  await expect(tryAgain(page, locale, "#map")).toHaveCount(0);
}

/** The map part has its load error and Try again, and no shelter. */
export async function expectNoShelters(page: Page, locale: Locale) {
  await seeAll(page.locator("#map").getByText(messages(locale).DiscoverMap.error), 1);
  await seeAll(tryAgain(page, locale, "#map"), 1);
  await expect(page.locator(".map-row, .map-dot, .map-card")).toHaveCount(0);
}
