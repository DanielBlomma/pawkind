import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { sql } from "../b28/db";
import { mapParts } from "../b75map/map";
import { expectSeen } from "./seen";

const shelterOf = "SELECT s.name FROM shelters s JOIN campaigns c ON c.shelter_id = s.id WHERE c.slug = :slug";

/**
 * plan-b158 criterion 4: the shelter of a sent B-66 campaign (place Sabah) is a row of the Discover map of B-75 with
 * its place, and it adds no dot: the map keeps the 4 dots of the seed shelters.
 */
export async function expectSabahRow(page: Page, locale: Loc, slug: string) {
  const name = String(sql(shelterOf, { slug })[0][0]);
  await page.goto(`/${locale}`, { waitUntil: "networkidle" });
  const { map, dots } = mapParts(page);
  const row = map.locator(".map-row", { hasText: name });
  await expect(row.locator(".map-row-place")).toContainText(texts[locale].Locations.sabah);
  await expectSeen(row.locator(".map-row-place"));
  await expect(dots).toHaveCount(4);
  for (let i = 0; i < 4; i++) await expect(dots.nth(i).locator(".map-point")).toHaveCount(1);
  await expectSeen(dots.locator(".map-point"));
  await expect(map.locator(`.map-dot[aria-label*="${name}"]`)).toHaveCount(0);
}
