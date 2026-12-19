import { expect } from "@playwright/test";

import { chip, expectList } from "../b7/steps";
import { test } from "../consoleErrors";

// K2 edge case (B-59): the list belongs to the last pushed chip.
test("K2 two quick pushes end with the list of the last chip", async ({ page }) => {
  await page.goto("/en");
  await expect(chip(page, "en", "")).toBeEnabled();
  await chip(page, "en", "medical").click();
  await chip(page, "en", "rescue").click();
  await expectList(page, "en", ["lucky-rescue"]);
  await expect(chip(page, "en", "rescue")).toHaveAttribute("aria-pressed", "true");
});
