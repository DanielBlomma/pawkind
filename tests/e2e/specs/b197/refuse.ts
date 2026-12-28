import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b75/shelter";
import { makePhoto, tooManyPixels } from "./photos";
import { placesOf } from "./places";
import { expectStatus, photosOf, upload } from "./upload";

/** The API saves this photo at the two places, and each photo path of before changes. */
export async function expectSaved(page: Page, locale: Loc, shelter: string, width: number, height: number) {
  const old = await photosOf(page, shelter);
  const photo = await makePhoto(page, "jpeg", width, height);
  for (const place of placesOf(page, locale)) {
    expect((await upload(page, place, photo))[0]).toBe(200);
    await expectStatus(place, texts[locale].ShelterEdit.saved, false);
  }
  const saved = await photosOf(page, shelter);
  expect(saved).not.toContain(null);
  for (const [i, path] of saved.entries()) expect(path).not.toBe(old[i]);
}

/** Each format above its limit gets the pixel message at the two places, and the two photos of before stay. */
export async function expectRefused(page: Page, locale: Loc, shelter: string) {
  const old = await photosOf(page, shelter);
  for (const { type, width, height, limit } of tooManyPixels) {
    const photo = await makePhoto(page, type, width, height);
    const detail = `Image too large: the maximum for ${limit} million pixels`;
    for (const place of placesOf(page, locale)) {
      expect(await upload(page, place, photo)).toEqual([413, { detail }]);
      await expectStatus(place, texts[locale].ShelterEdit.photoPixels, true);
    }
    expect(await photosOf(page, shelter)).toEqual(old);
  }
}
