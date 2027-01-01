import { expect, type Page } from "@playwright/test";

import { readTrack, type Frame } from "./track";

export const tops = (frames: Frame[]) => frames.map(({ top }) => top);

/**
 * From the first frame in which the element has the focus until now: it keeps the focus and its place in each frame. The
 * panel has the texts of "from" in the first of these frames, and the texts of "to" in the last.
 */
export async function expectSteady(page: Page, id: string, from: string[], to: string[]) {
  // The page drew the change, and then one more frame.
  const drawn = (texts: string) => window.track.frames.slice(-2).every(({ items }) => String(items) === texts);
  await page.waitForFunction(drawn, String(to), { timeout: 2000 });
  const { frames } = await readTrack(page);
  const used = frames.slice(frames.findIndex((frame) => frame.id === id));
  const [first, last] = [used[0], used.at(-1)!];
  expect(first.items, "the panel before the change").toEqual(from);
  expect(last.items, "the panel after the change").toEqual(to);
  expect([...new Set(used.map((frame) => frame.id))], "the focus").toEqual([id]);
  const move = Math.max(...tops(used).map((top) => Math.abs(top - first.top)));
  expect(move, `${id} was at ${first.top} px and is at ${last.top} px`).toBeLessThanOrEqual(1);
}
