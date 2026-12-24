import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { logIn } from "../b19/login";
import { openEdit } from "../b75/edit";
import { shelterIn } from "../b75/db/place";
import { texts } from "../b75/shelter";

export const t = texts.en.ShelterEdit;
export const file = (name: string) => new URL(`files/${name}`, import.meta.url).pathname;

/** A new approved shelter (Sabah: no map dot) with no photo: its member opens the edit mode of the own page. */
export async function openNewOwnPage(page: Page, request: APIRequestContext) {
  const shelter = await shelterIn(request, "sabah");
  await logIn(page, shelter);
  await openEdit(page, `/en/shelter/${shelter.id}?edit=1`);
  return shelter.id;
}

/** Uploads a file as the shelter photo, and gives the answer of the API through the web. */
export async function uploadShelterPhoto(page: Page, upload: string | { name: string; mimeType: string; buffer: Buffer }) {
  const answer = page.waitForResponse((r) => r.request().method() === "PUT" && r.url().endsWith("/page/photo"));
  await page.getByLabel(t.shelterPhoto).setInputFiles(upload);
  return answer;
}

/** The status line of the shelter photo shows the text, and the user sees it. */
export async function expectStatus(page: Page, text: string) {
  const status = page.locator("#edit-photo-status");
  await expect(status).toHaveText(text);
  await status.scrollIntoViewIfNeeded();
  expect(await status.evaluate((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).toBe(true);
}
