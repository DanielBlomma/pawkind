import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { proof } from "./amount";
import { confirm20, text, widths } from "./helpers";

for (const width of widths) {
  test(`k4 proof at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await confirm20(page, "en");
    const next = page.getByRole("heading", { level: 2, name: text.en.nextTitle });
    await expect(next).toBeVisible();
    await expect(page.getByRole("button", { name: text.en.follow })).toHaveAttribute("aria-pressed", "false");
    await proof(page, `k4-${width}`, next);
  });
}
