import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { look } from "./paint";
import type { Photo } from "./photo";

/** The largest difference of a colour between the small copies. The API encodes a photo again, so it changes a little. */
const tolerance = 25;
const difference = (a: number[], b: number[]) => a.reduce((most, value, i) => Math.max(most, Math.abs(value - b[i])), 0);
export const address = (type: string, bytes: Buffer) => `data:${type};base64,${bytes.toString("base64")}`;

/** The file at the address is all of the own photo, in its size and type, and it is not the photo of the other member. */
export async function expectPhoto(page: Page, url: string, own: Photo, other: Photo) {
  const saved = await page.evaluate(look, url);
  const sent = await page.evaluate(look, address(own.mimeType, own.buffer));
  const wrong = await page.evaluate(look, address(other.mimeType, other.buffer));
  expect([saved.type, ...saved.size]).toEqual(["image/jpeg", 5000, 5000]);
  expect(difference(saved.small, sent.small), `the difference from ${own.name}`).toBeLessThanOrEqual(tolerance);
  expect(difference(saved.small, wrong.small), `the difference from ${other.name}`).toBeGreaterThan(4 * tolerance);
}

/** After a reload, the member sees the own photo as the shelter photo. */
export async function expectOwnPhoto(page: Page, own: Photo, other: Photo) {
  await page.reload();
  const hero = page.locator(".shelter-hero-photo");
  await expectSeen(hero);
  await hero.scrollIntoViewIfNeeded();
  await expectPhoto(page, await hero.evaluate((element) => getComputedStyle(element).backgroundImage.slice(5, -2)), own, other);
}
