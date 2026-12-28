import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { mapParts } from "../b75map/map";
import { choose, main } from "../b195t/list";
import { confirm, toReview } from "../b195t/steps";

/** A sponsor selects these campaigns, confirms RM 100 for each one, and opens the dashboard with the link. */
export async function openDashboard(page: Page, locale: Loc, names: string[]) {
  await choose(page, locale, names, String(names.length * 100));
  await toReview(page, locale);
  await confirm(page, locale);
  await main(page).getByRole("link", { name: texts[locale].Sponsors.openDashboard }).click();
  await expect(page).toHaveURL(`/${locale}/sponsors/dashboard`);
  await expect(main(page).locator(".sponsor-list > li")).toHaveCount(names.length);
}

/** Opens Discover and pushes the row of the shelter in the map list. It gives the titles of the campaigns on the card. */
export async function openMapCard(page: Page, locale: Loc, shelter: string) {
  await page.goto(`/${locale}`, { waitUntil: "networkidle" });
  return selectOnMap(page, shelter);
}

/** Pushes the row of the shelter. Before this, the card shows a different shelter. */
export async function selectOnMap(page: Page, shelter: string) {
  const { map, rows, card } = mapParts(page);
  await expect(card).not.toHaveText(shelter);
  await rows.filter({ hasText: shelter }).click();
  await expect(card).toHaveText(shelter);
  await expectSeen(card);
  return map.locator(".map-entry-title");
}
