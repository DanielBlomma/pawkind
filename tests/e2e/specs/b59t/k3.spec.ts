import { expect, type Locator } from "@playwright/test";

import { proof } from "../b12t-proof";
import { allIds, chip, expectList, locales } from "../b7/steps";
import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";

// K3 (B-59): only the keyboard. Tab reaches each chip with a visible focus; Enter and Space select.
const outline = (target: Locator) =>
  target.evaluate((element) => [getComputedStyle(element).outlineStyle, parseFloat(getComputedStyle(element).outlineWidth)]);

for (const locale of locales) {
  test(`K3 /${locale} the chips work with Tab, Enter and Space`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const all = chip(page, locale, "");
    await expect(all).toBeEnabled();
    await tabTo(page, all);
    const [style, width] = await outline(all);
    expect(style).not.toBe("none");
    expect(width).toBeGreaterThanOrEqual(2);

    await page.keyboard.press("Tab");
    await expect(chip(page, locale, "medical")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(chip(page, locale, "medical")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page, locale, "medical")).toBeFocused();
    await expectList(page, locale, ["milo-vaccines", "bella-leg-surgery", "rimau-eye-treatment"]);

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(chip(page, locale, "sterilisation")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(chip(page, locale, "sterilisation")).toHaveAttribute("aria-pressed", "true");
    await expectList(page, locale, ["oyen-sterilisation", "max-sterilisation"]);
    if (locale === "en") await proof(page, "k3");

    for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
    await expect(all).toBeFocused();
    await page.keyboard.press("Enter");
    await expectList(page, locale, allIds);
    await expect(all).toHaveAttribute("aria-pressed", "true");
  });
}
