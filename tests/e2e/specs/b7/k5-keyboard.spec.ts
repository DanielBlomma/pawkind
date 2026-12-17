import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectVisibleFocus, filterWithTheKeyboard } from "./keyboard";
import { allIds, expectList, nameOf, search, widths } from "./steps";

for (const width of widths) {
  test(`K5 /ms at ${width} CSS px works with the keyboard only`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms");
    await filterWithTheKeyboard(page);

    await page.keyboard.press("Tab");
    const clear = page.getByRole("button", { name: messages("ms").Browse.clear });
    await expectVisibleFocus(clear);
    await proof(page, `k5-${width}`, search(page, "ms"));
    await page.keyboard.press("Enter");
    await expectList(page, "ms", allIds);
    await expectVisibleFocus(search(page, "ms"));

    // From the search field, Tab goes through the three selects to the first campaign link.
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    const link = page.getByRole("link", { name: nameOf("milo-vaccines", "ms") });
    await expectVisibleFocus(link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/ms/campaigns/milo-vaccines");
  });
}
