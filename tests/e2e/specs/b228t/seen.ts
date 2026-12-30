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

/** The button Try again of a part of Discover. */
export const tryAgain = (page: Page, locale: Locale, part: "#map" | "#campaigns") =>
  page.locator(part).getByRole("button", { name: messages(locale).Browse.tryAgain });
