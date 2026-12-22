import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectVisibleFocus, filterWithTheKeyboard } from "./keyboard";
import { allIds, chip, countText, nameOf, status, widths } from "./steps";

for (const width of widths) {
  test(`K5 /ms at ${width} CSS px works with the keyboard only`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms");
    await filterWithTheKeyboard(page);
    await proof(page, `k5-${width}`, chip(page, "ms", "sterilisation"));

    // Back with Shift+Tab to the chip "All", the reset.
    for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
    await expectVisibleFocus(chip(page, "ms", ""));
    await page.keyboard.press("Enter");
    await expect(status(page)).toHaveText(countText("ms", allIds.length));
    await expect(chip(page, "ms", "")).toBeFocused();

    // From "All", Tab goes through the four chips to the first campaign link.
    for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
    const link = page.getByRole("link", { name: nameOf("milo-vaccines", "ms") });
    await expectVisibleFocus(link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/ms/campaigns/milo-vaccines");
  });
}
