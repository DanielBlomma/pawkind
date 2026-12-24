import { expect, type Locator, type Page } from "@playwright/test";

/** Presses Tab from the current focus until the control has the focus, at most 80 times. */
export async function tabTo(page: Page, control: Locator) {
  for (let i = 0; i < 80 && !(await control.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  const ring = await control.evaluate((el) => [getComputedStyle(el).outlineStyle, parseFloat(getComputedStyle(el).outlineWidth)]);
  expect(ring[0], "a visible focus outline").not.toBe("none");
  expect(ring[1], "the width of the focus outline").toBeGreaterThanOrEqual(2);
}
