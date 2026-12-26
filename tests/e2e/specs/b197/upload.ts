import { expect, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "../b75/shelter";
import type { makePhoto } from "./photos";

type Photo = Awaited<ReturnType<typeof makePhoto>>;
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

/** The member selects the photo. The result is the status and the body of the API answer. */
export async function upload(page: Page, { input }: Place, photo: Photo) {
  await expect(input).toBeEnabled();
  const answer = page.waitForResponse((r) => r.request().method() === "PUT" && r.url().endsWith("/photo"));
  await input.setInputFiles(photo);
  const response = await answer;
  return [response.status(), await response.json()] as const;
}

/** The member sees the text in the status line, which a screen reader says (role=status). */
export async function expectStatus({ status }: Place, text: string, error: boolean) {
  await expect(status).toHaveText(text);
  await expect(status).toHaveRole("status");
  await expect(status).toHaveAttribute("data-error", String(error));
  await status.scrollIntoViewIfNeeded();
  expect(await status.evaluate((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).toBe(true);
}

/** The two photo paths of the own page: the shelter photo and the photo of the only team person. */
export async function photosOf(page: Page, shelter: string): Promise<(string | null)[]> {
  const answer = await page.request.get(`/api/shelters/${shelter}/page`);
  expect(answer.status()).toBe(200);
  const own = await answer.json();
  return [own.photo, own.team[0].photo];
}
