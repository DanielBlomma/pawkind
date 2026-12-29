import { readFileSync } from "node:fs";

import { expect, type Page } from "@playwright/test";

import { paint } from "./paint";

export type Photo = { name: string; mimeType: string; buffer: Buffer };

/** A JPEG of the animal. The largest permitted JPEG has 25 million pixels. */
export async function bigPhoto(page: Page, animal: "cat" | "dog", width = 5000, height = 5000): Promise<Photo> {
  const file = readFileSync(new URL(`../../../../ml/species-gate/test/${animal}.jpg`, import.meta.url));
  const src = `data:image/jpeg;base64,${file.toString("base64")}`;
  const buffer = Buffer.from(await page.evaluate(paint, { src, width, height }), "base64");
  expect(buffer.length).toBeGreaterThan(1024 * 1024);
  expect(buffer.length).toBeLessThan(5 * 1024 * 1024);
  return { name: `${animal}.jpg`, mimeType: "image/jpeg", buffer };
}
