import { expect, type Page } from "@playwright/test";

import { readTrack, startTrack } from "./track";

/** Scrolls until the last field has its top at this place in the window. */
export const putNeed = (page: Page, top: number) =>
  page.evaluate((to) => window.scrollBy(0, document.querySelector("#nc-need")!.getBoundingClientRect().top - to), top);

/** Turns the wheel 12 times in 1.4 seconds, and gives the frames from before the first turn to after the last. */
export async function turn(page: Page, dy: number) {
  await page.mouse.move(150, 300);
  await startTrack(page);
  await page.waitForTimeout(50);
  for (let count = 0; count < 12; count++) {
    await page.mouse.wheel(0, dy);
    await page.waitForTimeout(110);
  }
  await page.waitForTimeout(150);
  return (await readTrack(page)).frames;
}

type Frames = Awaited<ReturnType<typeof turn>>;

/** The movement from the first frame, in the sequence of the frames, without repeats. */
function path(frames: Frames, part: "top" | "scroll") {
  return frames.map((frame) => Math.round(frame[part] - frames[0][part])).filter((place, index, all) => place !== all[index - 1]);
}

/** The panel changed while the wheel turned, and the page moved only as the wheel moved it in the control run. */
export function expectOnlyWheel(frames: Frames, control: Frames, part: "top" | "scroll") {
  const change = frames.findIndex(({ items }, index) => index > 0 && String(items) !== String(frames[index - 1].items));
  expect(change, "the panel changed").toBeGreaterThan(0);
  expect(path(frames.slice(0, change), part).length, "turns before the change").toBeGreaterThan(1);
  expect(path(frames.slice(change), part).length, "turns after the change").toBeGreaterThan(1);
  expect(new Set(control.map(({ items }) => String(items))).size, "changes in the control run").toBe(1);
  expect(path(frames, part)).toEqual(path(control, part));
}
