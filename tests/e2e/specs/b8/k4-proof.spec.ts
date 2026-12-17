import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { widths } from "./steps";

test.use({ document404: true });

for (const width of widths) {
  test(`K4 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms/campaigns/xyz");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kempen tidak ditemui");
    await proof(page, `k4-${width}`, page.locator("body"));
  });
}
