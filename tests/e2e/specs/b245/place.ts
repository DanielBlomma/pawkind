import { expect, type Locator, type Page } from "@playwright/test";

/** The two windows of the task. */
export const sizes = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

/** The top of the field in the window, in CSS px. */
export const topOf = (field: Locator) => field.evaluate((element) => element.getBoundingClientRect().top);

/** Scrolls to the end of the page, or to this number of px above it. */
export const toEnd = (page: Page, above = 0) =>
  page.evaluate((px) => window.scrollTo(0, document.documentElement.scrollHeight - window.innerHeight - px), above);

/** The element has the focus, and its top is at the same place as before. */
export async function expectInPlace(element: Locator, before: number) {
  await expect(element).toBeFocused();
  const top = await topOf(element);
  expect(Math.abs(top - before), `from ${before} px to ${top} px`).toBeLessThanOrEqual(1);
}

/** The field is also fully in the window. */
export async function expectSamePlace(field: Locator, before: number) {
  await expectInPlace(field, before);
  await expect(field).toBeInViewport({ ratio: 1 });
}
