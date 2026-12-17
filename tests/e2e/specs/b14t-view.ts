import { expect, type Locator, type Page } from "@playwright/test";

import { edgeColours } from "./b14t-photo";

/** The photo has its ratio, fits the width, and shows the mark of each edge. The page does not scroll sideways. */
export async function expectFullPhoto(page: Page, photo: Locator, width: number) {
  const box = (await photo.boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(0.75, 2);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(await edgeColours(page, photo)).toEqual(["red", "green", "blue", "yellow"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

/** Each control is 44×44 CSS px or more. */
export async function expectTargets(controls: Locator[]) {
  for (const control of controls) {
    const box = (await control.boundingBox())!;
    expect(Math.min(box.width, box.height), await control.innerText()).toBeGreaterThanOrEqual(44);
  }
}
