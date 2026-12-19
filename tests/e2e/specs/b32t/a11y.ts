import { expect, type Locator, type Page } from "@playwright/test";

import { focusOutline } from "../b15t-focus";

/** The control has a touch area of 44×44 CSS px or more (#2125). */
export async function big(control: Locator) {
  const box = await control.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

/** Tab from the top of the page reaches the control, and its focus outline shows with 3:1 contrast. */
export async function tabTo(page: Page, control: Locator) {
  await page.locator("body").focus();
  for (let presses = 0; presses < 40 && !(await control.evaluate((e) => e === document.activeElement)); presses++) {
    await page.keyboard.press("Tab");
  }
  await expect(control).toBeFocused();
  const outline = await control.evaluate(focusOutline);
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
  expect(outline.ratio).toBeGreaterThanOrEqual(3);
}

/** No horizontal scroll at the width of the page. */
export async function noSideScroll(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client);
}
