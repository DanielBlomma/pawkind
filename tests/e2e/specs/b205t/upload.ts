import { expect, type Locator, type Page, type Request } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { texts } from "../b75/shelter";
import { expectAnimal } from "./animal";
import type { Animal, Photo } from "./photo";

const isPhoto = (request: Request) => request.method() === "PUT" && request.url().endsWith("/photo");
type Sent = { status: number; start: number; end: number };

/** The member selects the photo. Gives the status of the answer, and the times of the request and of the answer. */
export async function send(page: Page, photo: Photo, input: Locator = page.getByLabel(texts.en.ShelterEdit.shelterPhoto)): Promise<Sent> {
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

/** After a reload, the member sees the own photo as the shelter photo. */
export async function expectOwnPhoto(page: Page, animal: Animal) {
  await page.reload();
  const hero = page.locator(".shelter-hero-photo");
  await expectSeen(hero);
  await hero.scrollIntoViewIfNeeded();
  await expectAnimal(page, await hero.evaluate((element) => getComputedStyle(element).backgroundImage.slice(5, -2)), animal);
}
