import { readFileSync } from "node:fs";

import { expect, type Page } from "@playwright/test";

import { draw } from "./draw";

const MB = 1024 * 1024;
const source = (animal: string) => new URL(`../../../../ml/species-gate/test/${animal}.jpg`, import.meta.url);
export type Upload = { name: string; mimeType: string; buffer: Buffer<ArrayBuffer> };

/** A photo of the dog or the cat with real detail, below 5 MB. A PNG has no grain, because it has no loss. */
export async function realPhoto(page: Page, type: string, width: number, height: number, animal = "dog"): Promise<Upload> {
  const src = `data:image/jpeg;base64,${readFileSync(source(animal)).toString("base64")}`;
  const mimeType = `image/${type}`;
  const drawing = { src, mime: mimeType, width, height, grain: type !== "png" };
  const buffer = Buffer.from(await page.evaluate(draw, drawing), "base64");
  expect(buffer.length).toBeLessThan(5 * MB);
  return { name: `${animal}.${type}`, mimeType, buffer };
}
