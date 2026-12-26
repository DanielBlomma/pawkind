import { expect, type APIRequestContext, type Page } from "@playwright/test";

import type { ThemeName } from "../../../../packages/design-system/src/index";
import type { Loc } from "../b75/shelter";
import { mapParts, seed } from "../b75map/map";
import { getJson, type Card } from "../b75t/api";
import { drawn } from "../b190t/picture";
import { expectSeen } from "../b190t/seen";
import { selectTheme } from "../theme/themeSteps";

type View = { locale: Loc; width: number; theme: ThemeName };

export async function openDiscover(page: Page, { locale, width, theme }: View) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/${locale}`, { waitUntil: "networkidle" });
  await selectTheme(page, theme);
}

/** Selects the shelter in the map list, and gives its campaigns from the API. The card shows each of them. */
export async function selectShelter(page: Page, request: APIRequestContext, id: string) {
  const { map, row, card } = mapParts(page);
  await row(id).click();
  await expect(card).toHaveText(seed.find((shelter) => shelter.id === id)!.name);
  const campaigns = (await getJson<Card[]>(request, "/campaigns")).filter(({ shelter }) => shelter.id === id);
  expect(campaigns.length, id).toBeGreaterThan(0);
  await expect(map.locator(".map-entry")).toHaveCount(campaigns.length);
  return campaigns;
}

/** The picture of the bar of a campaign on the open card, when the user sees the bar and the percent of the API. */
export async function barOf(page: Page, locale: Loc, { name, raised, target }: Card) {
  const entry = page.locator("#map .map-entry").filter({ has: page.getByText(name[locale], { exact: true }) });
  const percent = entry.locator(".map-entry-percent");
  await expect(percent).toHaveText(`${Math.round((raised / target) * 100)}%`);
  await expectSeen(percent);
  const bar = entry.locator(".map-entry-bar");
  await expectSeen(bar);
  return drawn(page, bar);
}
