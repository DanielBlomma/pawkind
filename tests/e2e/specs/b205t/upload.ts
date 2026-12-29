import { expect, type Locator, type Page, type Request } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { texts } from "../b75/shelter";
import type { Photo } from "./photo";

/** A photo input, and the end of the address of its upload. */
type Place = { input: Locator; path: RegExp };
export const shelterPlace = (page: Page): Place => ({ input: page.getByLabel(texts.en.ShelterEdit.shelterPhoto), path: /\/page\/photo$/ });
type Sent = { status: number; start: number; end: number };

/** The member selects the photo. Gives the status of the answer, and the times of the request and of the answer. */
export async function send(page: Page, photo: Photo, { input, path } = shelterPlace(page)): Promise<Sent> {
  const isPhoto = (request: Request) => request.method() === "PUT" && path.test(request.url());
  await expect(input).toBeEnabled();
  const asked = page.waitForRequest(isPhoto).then(() => Date.now());
  const answered = page.waitForResponse((response) => isPhoto(response.request()));
  await input.setInputFiles(photo);
  const start = await asked;
  return { start, status: (await answered).status(), end: Date.now() };
}

/** Each request started before the first answer came. */
export function expectSameTime(sent: Sent[]) {
  expect(Math.max(...sent.map(({ start }) => start))).toBeLessThan(Math.min(...sent.map(({ end }) => end)));
}

/** The member sees this text in the status line of the shelter photo. */
export async function expectStatus(page: Page, text: string) {
  const status = page.locator("#edit-photo-status");
  await expect(status).toHaveText(text);
  await status.scrollIntoViewIfNeeded();
  await expectSeen(status);
}
