import { randomBytes } from "node:crypto";

import type { Page } from "@playwright/test";

import type { Photo } from "../b205t/photo";
import { texts, type Loc } from "../b75/shelter";

/** The same picture in a file of this size: a JPEG reader ignores the bytes after the end of the image. */
export const grow = (photo: Photo, size: number) => ({ ...photo, buffer: Buffer.concat([photo.buffer, randomBytes(size - photo.buffer.length)]) });

/** The member selects the shelter photo. Gives the status and the error text of the answer. */
export async function selectPhoto(page: Page, locale: Loc, photo: Photo) {
  const answer = page.waitForResponse((response) => response.request().method() === "PUT" && response.url().endsWith("/page/photo"));
  await page.getByLabel(texts[locale].ShelterEdit.shelterPhoto).setInputFiles(photo);
  const response = await answer;
  return [response.status(), (await response.json()).detail];
}
