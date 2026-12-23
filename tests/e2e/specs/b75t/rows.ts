import { expect, type Locator, type Page } from "@playwright/test";

import { placeOf } from "../../../../apps/web/lib/places";
import { fill, texts, type Loc } from "../b75/shelter";
import { plural, type Summary } from "./api";

/** Checks the row of a shelter: name, place line and open campaigns. Gives the place name when the place has a dot. */
export async function expectRow(map: Locator, locale: Loc, s: Summary, open: number) {
  const t = texts[locale];
  const row = map.locator(`li[data-shelter="${s.id}"] .map-row`);
  await expect(row.locator(".map-row-name")).toHaveText(s.name);
  await expect(row.locator(".map-row-count")).toHaveText(plural(t.DiscoverMap.campaigns, open, locale));
  const place = placeOf(s.place);
  if (!s.place || !place) {
    await expect(row.locator(".map-row-place")).toHaveCount(0);
    return null;
  }
  const name = t.Locations[s.place as keyof typeof t.Locations];
  const coords = fill(t.DiscoverMap.coords, { lat: place.lat.toFixed(2), lon: place.lon.toFixed(2) });
  await expect(row.locator(".map-row-place")).toHaveText(`${name} · ${coords}`);
  return place.map ? name : null;
}

/** The heading of the map and the hero count the shelters, and the map name counts the dots. */
export async function expectCounts(page: Page, locale: Loc, shelters: number, dots: number) {
  const t = texts[locale];
  const map = page.locator("#map");
  const heading = `${plural(t.DiscoverMap.title, shelters, locale)}${t.DiscoverMap.titleEnd}`;
  await expect(map.getByRole("heading", { level: 2 })).toHaveText(heading);
  const hero = plural(t.Discover.shelters, shelters, locale);
  await expect(page.locator(".hero-shelters")).toHaveText(new RegExp(`^${hero}( · |$)`));
  await expect(map.getByRole("group", { name: plural(t.DiscoverMap.label, dots, locale) })).toBeVisible();
}
