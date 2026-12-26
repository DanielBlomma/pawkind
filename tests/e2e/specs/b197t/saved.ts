import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b75/shelter";
import { expectSaved } from "./editor";
import { realPhoto } from "./realPhoto";
import { shownPhotos } from "./shown";

/** A correct JPEG of this size saves at the two places, and the page shows it with no reload. */
export async function saveAndSee(page: Page, locale: Loc, width: number, height: number) {
  await expectSaved(page, locale, await realPhoto(page, "jpeg", width, height));
  const photos = await shownPhotos(page);
  expect(photos.map((photo) => photo.size)).toEqual([[width, height], [width, height]]);
  return photos;
}
