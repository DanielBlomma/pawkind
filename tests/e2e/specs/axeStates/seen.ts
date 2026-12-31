import { expect, type Locator } from "@playwright/test";

/**
 * The user sees the element (B-138 T3, memory #3382): Playwright visibility, then checkVisibility with the opacity and
 * the visibility of the element and its parents, and a drawn size above 0. Use it for the element that shows a state.
 * timeout: the time in ms that each of the two checks waits, if it is not the time of the config.
 */
export async function expectSeen(locator: Locator, timeout?: number) {
  await expect(locator).toBeVisible({ timeout });
  const drawn = () =>
    locator.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 0 && box.height > 0;
    });
  await expect.poll(drawn, { message: "the user sees the element", timeout }).toBe(true);
}
