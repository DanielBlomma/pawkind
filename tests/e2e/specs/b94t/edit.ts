import { expect, type Page } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { logIn } from "../b19/login";
import { openEdit } from "../b75/edit";
import { texts } from "../b75/shelter";

export const t = texts.en.ShelterEdit;
export const shelter = "selangor-stray-care";
export const file = (name: string) => new URL(`files/${name}`, import.meta.url).pathname;

/** A member of the approved shelter opens the edit mode of the own shelter page. */
export async function openOwnPage(page: Page) {
  await logIn(page, makeMember(shelter));
  await openEdit(page, `/en/shelter/${shelter}?edit=1`);
}

/** Uploads a file as the shelter photo, and gives the answer of the API through the web. */
export async function uploadShelterPhoto(page: Page, upload: string | { name: string; mimeType: string; buffer: Buffer }) {
  const answer = page.waitForResponse(
    (r) => r.request().method() === "PUT" && r.url().endsWith(`/api/shelters/${shelter}/page/photo`),
  );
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
