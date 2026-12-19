import { expect, type Page } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { type Locale, messages } from "../campaignText";

/** The acceptance tests of the browse page (B-7, criteria 1 to 5). */

export const widths = [1280, 390] as const;
export const locales = ["en", "ms"] as const;
export const allIds = campaignViews.map((view) => view.campaign.id);
export const nameOf = (id: string, locale: Locale) => campaignViews.find((view) => view.campaign.id === id)!.campaign.name[locale];

export const cards = (page: Page) => page.locator(".browse-list > li");
export const status = (page: Page) => page.getByRole("status").filter({ hasText: /campaigns? found|kempen dijumpai/ });
/** A type-of-help chip of Discover; the empty cause is the chip "All". */
export function chip(page: Page, locale: Locale, cause: string) {
  const text = messages(locale);
  const name = cause ? text.Causes[cause] : text.Browse.allChip;
  return page.getByRole("group", { name: text.Browse.causeLabel }).getByRole("button", { name, exact: true });
}

export function countText(locale: Locale, count: number) {
  if (locale === "en") return count === 0 ? "No campaigns found" : count === 1 ? "1 campaign found" : `${count} campaigns found`;
  return count === 0 ? "Tiada kempen dijumpai" : `${count} kempen dijumpai`;
}

/** The list shows exactly these campaigns in this sequence, and the live region says the same count. */
export async function expectList(page: Page, locale: Locale, ids: string[]) {
  await expect(status(page)).toHaveText(countText(locale, ids.length));
  await expect(cards(page).getByRole("heading", { level: 2 })).toHaveText(ids.map((id) => nameOf(id, locale)));
  await expect(cards(page)).toHaveCount(ids.length);
}
