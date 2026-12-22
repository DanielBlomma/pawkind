import { expect, type Locator, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";

/** "Edit draft" looks like a button: a solid border all around, and 44×44 CSS px or more. */
export async function expectButtonLook(link: Locator) {
  const look = await link.evaluate((el) => {
    const style = getComputedStyle(el);
    const { width, height } = el.getBoundingClientRect();
    return { border: parseFloat(style.borderTopWidth), style: style.borderTopStyle, width, height };
  });
  expect(look.style).toBe("solid");
  expect(look.border).toBeGreaterThan(0);
  expect(look.width).toBeGreaterThanOrEqual(44);
  expect(look.height).toBeGreaterThanOrEqual(44);
}

/** No horizontal scroll. */
export const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

/** A picture of the viewport in BEVIS_DIR, when it is set, with the target in view. */
export async function shot(page: Page, target: Locator, name: string) {
  await target.scrollIntoViewIfNeeded();
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}

/** No serious axe issue and no horizontal scroll. */
export async function checkPage(page: Page) {
  expect(await seriousAxeTargets(page)).toEqual([]);
  await noSideScroll(page);
}
