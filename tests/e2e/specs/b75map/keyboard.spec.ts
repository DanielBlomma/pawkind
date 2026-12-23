import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../pages";
import { mapParts, seed } from "./map";

// B-75 criterion 1: the map works with the keyboard. Tab goes to each dot and each row, Enter and Space select the
// shelter, the dot, the row and the card agree, and the focus stays on the control.
for (const locale of locales) {
  test(`/${locale}: the dots and the rows of the map work with the keyboard`, async ({ page }) => {
    await page.goto(`/${locale}`, { waitUntil: "networkidle" });
    const { dots, row, pressed, card, link } = mapParts(page);
    await expect(dots).toHaveCount(4);
    await expect(row(seed[2].id)).toHaveAttribute("aria-pressed", "true");
    await dots.nth(0).focus();
    await page.keyboard.press("Tab");
    await expect(dots.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dots.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(row(seed[1].id)).toHaveAttribute("aria-pressed", "true");
    await expect(card).toHaveText(seed[1].name);
    await expect(pressed).toHaveCount(2);
    await expect(dots.nth(1)).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    await expect(row(seed[0].id)).toBeFocused();
    await page.keyboard.press("Space");
    await expect(row(seed[0].id)).toHaveAttribute("aria-pressed", "true");
    await expect(dots.nth(0)).toHaveAttribute("aria-pressed", "true");
    await expect(card).toHaveText(seed[0].name);
    await expect(pressed).toHaveCount(2);
    await expect(row(seed[0].id)).toBeFocused();
    await expect(link).toHaveAttribute("href", `/${locale}/shelter/${seed[0].id}`);
  });
}
