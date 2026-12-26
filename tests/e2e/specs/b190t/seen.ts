import { expect, type Locator } from "@playwright/test";

/** The user sees the element: it is visible, and it has a drawn size. */
export async function expectSeen(part: Locator) {
  expect(await part.evaluate((element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).toBe(true);
  const box = await part.boundingBox();
  expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThan(0);
}
