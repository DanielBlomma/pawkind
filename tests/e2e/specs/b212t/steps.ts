import { expect, type Page } from "@playwright/test";

import { api } from "../axeStates/users";
import type { Loc } from "../b19/login";
import { pay } from "../b194/pay";
import type { Campaign } from "./campaigns";

/** The logged-in donor donates RM 20 to each campaign in the app, in this sequence. */
export async function donateTo(page: Page, locale: Loc, campaigns: Campaign[]) {
  for (const { id } of campaigns) {
    await page.goto(`/${locale}/campaigns/${id}/donate/review?amount=20`);
    await pay(page, locale, id);
  }
}

/** The logged-in donor follows the campaign with no donation. */
export async function follow(page: Page, { id }: Campaign) {
  expect((await page.request.put(`${api}/donor/follows/${id}`)).status()).toBe(204);
}

/** A picture at the width of the page in BEVIS_DIR, only when it is set: of the full page, or from the list. */
export async function picture(page: Page, name: string, list?: "animals" | "donations") {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  if (list) await page.locator(`#donor-${list}`).evaluate((title) => title.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.screenshot({ path: `${dir}/${name}-${page.viewportSize()?.width}.png`, fullPage: !list });
}

/** The page has no horizontal scroll. */
export async function expectFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}
