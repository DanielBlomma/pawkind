import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import type { Page } from "@playwright/test";

import type { Photo } from "../b205t/photo";
import { texts, type Loc } from "../b75/shelter";

/** The same picture in a file of this size: a JPEG reader ignores the bytes after the end of the image. */
export const grow = (photo: Photo, size: number) => ({ ...photo, buffer: Buffer.concat([photo.buffer, randomBytes(size - photo.buffer.length)]) });

/**
 * The member selects the shelter photo. Gives the status and the JSON of the answer. The photo is a temporary file,
 * because a large buffer in setInputFiles stops Chromium when it has little memory.
 */
export async function selectPhoto(page: Page, locale: Loc, photo: Photo) {
  const folder = mkdtempSync(path.join(tmpdir(), "pawkind-b226t-"));
  const file = path.join(folder, photo.name);
  try {
    writeFileSync(file, photo.buffer);
    const answer = page.waitForResponse((response) => response.request().method() === "PUT" && response.url().endsWith("/page/photo"));
    await page.getByLabel(texts[locale].ShelterEdit.shelterPhoto).setInputFiles(file);
    const response = await answer;
    return { status: response.status(), json: await response.json() };
  } finally {
    rmSync(folder, { recursive: true });
  }
}
