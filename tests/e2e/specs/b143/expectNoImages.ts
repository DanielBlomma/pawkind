import { expect, type Locator } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** The card shows, and it has no share image and no download. */
export async function expectNoImages(card: Locator, locale: Loc) {
  await expect(card).toBeVisible();
  await expect(card.locator(".share-image")).toHaveCount(0);
  const { square, vertical } = texts[locale].ShareKit.image;
  for (const { download } of [square, vertical]) await expect(card.getByText(download)).toHaveCount(0);
}
