import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { checkHelp } from "./helpText";

// B-121 criterion 1, edge case: after EN / BM in the header, the paragraph is in the new language only.
for (const width of [1280, 390]) {
  test(`at ${width}, EN / BM changes the Help paragraph to the other language`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/help");
    await checkHelp(page, "en");
    const banner = page.getByRole("banner");
    await banner.getByRole("link", { name: "BM Bahasa Melayu", exact: true }).click();
    await expect(page).toHaveURL("/ms/help");
    await checkHelp(page, "ms");
    await banner.getByRole("link", { name: "EN English", exact: true }).click();
    await expect(page).toHaveURL("/en/help");
    await checkHelp(page, "en");
  });
}
