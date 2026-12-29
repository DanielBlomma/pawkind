import { readFileSync } from "node:fs";

import { expect, type Page } from "@playwright/test";

import { paint, type Color } from "./paint";

const [red, green, blue, yellow]: Color[] = [[200, 40, 40], [40, 150, 60], [40, 70, 200], [230, 200, 40]];
/** Each animal has a different colour in each corner, so the photo of one member is never the photo of the other. */
export const corners = { cat: [red, green, blue, yellow], dog: [blue, yellow, green, red] };
export type Animal = keyof typeof corners;
export type Photo = { name: string; mimeType: string; buffer: Buffer };

/** A JPEG of the animal. The largest permitted JPEG has 25 million pixels. */
export async function bigPhoto(page: Page, animal: Animal, width = 5000, height = 5000): Promise<Photo> {
  const file = readFileSync(new URL(`../../../../ml/species-gate/test/${animal}.jpg`, import.meta.url));
  const src = `data:image/jpeg;base64,${file.toString("base64")}`;
  const buffer = Buffer.from(await page.evaluate(paint, { src, width, height, corners: corners[animal] }), "base64");
  expect(buffer.length).toBeGreaterThan(1024 * 1024);
  expect(buffer.length).toBeLessThan(5 * 1024 * 1024);
  return { name: `${animal}.jpg`, mimeType: "image/jpeg", buffer };
}
