import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { messages, type Locale } from "../campaignText";

/** The user sees each of the items, and there are count items. */
export async function seeAll(items: Locator, count: number) {
  await expect(items).toHaveCount(count);
  for (const item of await items.all()) {
    await item.scrollIntoViewIfNeeded();
    await expectSeen(item);
  }
}

/** The user sees each of the texts, in this sequence. */
export async function seeTexts(items: Locator, texts: string[]) {
  await seeAll(items, texts.length);
  await expect(items).toContainText(texts);
}

/** The button Try again of a part of Discover. */
export const tryAgain = (page: Page, locale: Locale, part: "#map" | "#campaigns") =>
  page.locator(part).getByRole("button", { name: messages(locale).Browse.tryAgain });

/** Pushes Try again after React loads (data-hydrated of the list), as a user does. */
export async function pushTryAgain(page: Page, locale: Locale, part: "#map" | "#campaigns") {
  await expect(page.locator(".browse-list")).toHaveAttribute("data-hydrated", "true");
  await tryAgain(page, locale, part).click();
}
