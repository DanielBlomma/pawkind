import { expect, type Locator, type Page } from "@playwright/test";

import { expectList, search, select } from "./steps";

/** The focused element has a visible outline. */
export async function expectVisibleFocus(locator: Locator) {
  await expect(locator).toBeFocused();
  const outline = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
}

/** K5 in ms: the search field and the three selects with the keyboard only, until no campaign agrees. */
export async function filterWithTheKeyboard(page: Page) {
  // The skip link, then the search field is the first control of the main content.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expectVisibleFocus(search(page, "ms"));
  await page.keyboard.type("pemandulan");
  await expectList(page, "ms", ["oyen-sterilisation", "max-sterilisation"]);

  await page.keyboard.press("Tab");
  await expectVisibleFocus(select(page, "ms", "speciesLabel"));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(select(page, "ms", "speciesLabel")).toHaveValue("dog");
  await expectList(page, "ms", ["max-sterilisation"]);

  await page.keyboard.press("Tab");
  await expectVisibleFocus(select(page, "ms", "locationLabel"));
  await page.keyboard.press("ArrowDown");
  await expect(select(page, "ms", "locationLabel")).toHaveValue("kuala-lumpur");
  await expectList(page, "ms", ["max-sterilisation"]);

  await page.keyboard.press("Tab");
  await expectVisibleFocus(select(page, "ms", "causeLabel"));
  await page.keyboard.press("ArrowDown");
  await expect(select(page, "ms", "causeLabel")).toHaveValue("medical");
  await expectList(page, "ms", []);
}
