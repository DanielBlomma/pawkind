import { expect, type Page } from "@playwright/test";

import { readTrack } from "./track";

/**
 * From the first frame in which the element of the record has the focus until now: it keeps the focus and its place in
 * each frame. The panel has the texts of "from" in the first of these frames, and the texts of "to" in the last.
 */
export async function expectSteady(page: Page, from: string[], to: string[]) {
  // The page drew the change, and then one more frame.
  const drawn = (texts: string) => window.track.frames.slice(-2).every(({ items }) => String(items) === texts);
  await page.waitForFunction(drawn, String(to), { timeout: 2000 });
  const { frames } = await readTrack(page);
  const start = frames.findIndex(({ focused }) => focused);
  expect(start, "the element got the focus").toBeGreaterThanOrEqual(0);
  const used = frames.slice(start);
  const [first, last] = [used[0], used.at(-1)!];
  expect(first.items, "the panel before the change").toEqual(from);
  expect(last.items, "the panel after the change").toEqual(to);
  expect(used.filter(({ focused }) => !focused), "the frames without the focus").toEqual([]);
  const move = Math.max(...used.map(({ top }) => Math.abs(top - first.top)));
  expect(move, `the element was at ${first.top} px and is at ${last.top} px`).toBeLessThanOrEqual(1);
}
