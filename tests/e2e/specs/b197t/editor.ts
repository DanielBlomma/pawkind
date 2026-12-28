import { expect, type Page } from "@playwright/test";

import { openEdit } from "../b75/edit";
import type { Loc } from "../b75/shelter";
import { addPerson } from "../b75/team";
import { placesOf } from "../b197/places";
import { expectStatus, upload } from "../b197/upload";
import type { Upload } from "./realPhoto";

export const savedText: Record<Loc, string> = { en: "Saved.", ms: "Disimpan." };

/** The member adds one team person, and opens the edit mode in the language. */
export async function openWithPerson(page: Page, shelter: string, locale: Loc) {
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
  await addPerson(page, "Vet", "Aina");
  await openEdit(page, `/${locale}/shelter/${shelter}?edit=1`, locale);
}

/** The API refuses the photo with the status at the shelter photo (0) or the person (1), and the text shows. */
export async function expectRefused(page: Page, locale: Loc, at: number, photo: Upload, status: number, text: string) {
  const place = placesOf(page, locale)[at];
  expect((await upload(page, place, photo))[0]).toBe(status);
  await expectStatus(place, text, true);
}

/** The photo saves at the two places. */
export async function expectSaved(page: Page, locale: Loc, photo: Upload) {
  for (const place of placesOf(page, locale)) {
    expect((await upload(page, place, photo))[0]).toBe(200);
    await expectStatus(place, savedText[locale], false);
  }
}
