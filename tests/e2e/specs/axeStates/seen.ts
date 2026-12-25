import { expect, type Locator } from "@playwright/test";

/**
 * The user sees the element (B-138 T3, memory #3382): Playwright visibility, then checkVisibility with the opacity and
 * the visibility of the element and its parents, and a drawn size above 0. Use it for the element that shows a state.
 */
export async function expectSeen(locator: Locator) {
  await expect(locator).toBeVisible();
  const drawn = () =>
    locator.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 0 && box.height > 0;
    });
  await expect.poll(drawn, { message: "the user sees the element" }).toBe(true);
}
