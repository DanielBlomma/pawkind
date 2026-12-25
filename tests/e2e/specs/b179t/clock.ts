import { expect, type Page } from "@playwright/test";

import type { Upload } from "../b122t/see";
import type { Parts } from "./parts";
import { watch } from "./watch";

/** Starts the clock at the next photo select. */
export const startClock = (page: Page, { s, f }: Parts) =>
  page.evaluate(watch, { busy: s.t.PhotoTips.busy, preview: f.t.photoPreview, next: f.t.continue });

/** The first ready frame after the photo select: the time, the busy frames, what shows, and if Continue is available. */
export async function readClock(page: Page) {
  await page.waitForFunction(() => window.clock.end > 0, undefined, { timeout: 15_000 });
  const { start, end, ...ready } = await page.evaluate(() => window.clock);
  return { ms: Math.round(end - start), ...ready };
}

/** In the first frame that shows the photo with its tips, or the note, Continue is available. */
export async function expectReady(page: Page, shows: "tips" | "note") {
  expect(await readClock(page)).toMatchObject({ shows, next: true });
}

/** Selects a file, and waits for its photo with the tips, or for the note. */
export async function select(parts: Parts, file: Upload, shows: "tips" | "note") {
  await startClock(parts.s.page, parts);
  await parts.s.input.setInputFiles(file);
  await expectReady(parts.s.page, shows);
}
