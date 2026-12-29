import { expect, type Page } from "@playwright/test";

import { look } from "../b205t/paint";
import type { Upload } from "../b197t/realPhoto";

const address = (type: string, bytes: Buffer) => `data:${type};base64,${bytes.toString("base64")}`;

/** The picture at the address is the photo: the same size and the same colours. The API encodes a photo again. */
export async function expectSamePhoto(page: Page, url: string, photo: Upload) {
  const saved = await page.evaluate(look, url);
  const sent = await page.evaluate(look, address(photo.mimeType, photo.buffer));
  expect(saved.size).toEqual(sent.size);
  const difference = Math.max(...saved.small.map((value, i) => Math.abs(value - sent.small[i])));
  expect(difference, "the largest difference of a colour").toBeLessThanOrEqual(25);
}

/** The same check for the bytes of an answer of the API. */
export const expectSameBytes = (page: Page, type: string, bytes: Buffer, photo: Upload) =>
  expectSamePhoto(page, address(type, bytes), photo);
