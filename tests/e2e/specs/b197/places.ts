import type { Locator, Page } from "@playwright/test";

import { texts, type Loc } from "../b75/shelter";

/** A photo place of the editor: its file input and its status line. */
export type Place = { input: Locator; status: Locator };

/** The two photo places of the editor of a shelter with one team person: the shelter photo and the person photo. */
export function placesOf(page: Page, locale: Loc): Place[] {
  const card = page.locator(".team-card--edit");
  return [
    { input: page.getByLabel(texts[locale].ShelterEdit.shelterPhoto), status: page.locator("#edit-photo-status") },
    { input: card.locator('input[type="file"]'), status: card.locator("[id$=-photo-status]") },
  ];
}
