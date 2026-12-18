import { expect, type Locator, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";

export const widths = [1280, 390] as const;

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 40; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

/** Pastes the text into the field with the focus, as from a password manager. */
export async function paste(page: Page, text: string) {
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("ControlOrMeta+V");
}

/** No serious axe issue, no horizontal scroll, and each control of main is 44×44 CSS px or more. */
export async function checkPage(page: Page) {
  expect(await seriousAxeTargets(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const box of await page.locator("main input, main button").evaluateAll((all) =>
    all.map((el) => el.getBoundingClientRect()).map(({ width, height }) => ({ width, height })),
  )) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
}

/** A picture of the proof in BEVIS_DIR, when it is set. */
export async function picture(page: Page, name: string) {
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png`, fullPage: true });
}
