import { expect, type Locator, type Page } from "@playwright/test";

import { tabTo } from "../donate/journey/steps";
import { chip, expectList } from "./steps";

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

/** K5 in ms: the chips with the keyboard only. Tab goes from chip to chip; Enter and Space push a chip. */
export async function filterWithTheKeyboard(page: Page) {
  await expect(chip(page, "ms", "")).toBeEnabled();
  // The skip link, then Tab through the Discover chapters (B-51) to the chip "All".
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await tabTo(page, chip(page, "ms", ""));
  await expectVisibleFocus(chip(page, "ms", ""));

  await page.keyboard.press("Tab");
  await expectVisibleFocus(chip(page, "ms", "medical"));
  await page.keyboard.press("Enter");
  await expectList(page, "ms", ["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"]);
  await expect(chip(page, "ms", "medical")).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectVisibleFocus(chip(page, "ms", "sterilisation"));
  await page.keyboard.press("Space");
  await expectList(page, "ms", ["oyen-sterilisation", "max-sterilisation"]);
  await expect(chip(page, "ms", "medical")).toHaveAttribute("aria-pressed", "false");
}
