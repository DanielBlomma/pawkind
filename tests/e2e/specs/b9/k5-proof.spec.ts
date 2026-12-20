import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { setTheme } from "../themes";
import { amountStep, text, wcagTags, widths } from "./data";
import { proofAtTitle, test } from "./fixture";
import { mainAlert, typeOther } from "./steps";

for (const width of widths) {
  test(`K5 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(amountStep("ms"));
    await setTheme(page, "high-contrast");
    await typeOther(page, "ms", "abc");
    await expect(mainAlert(page)).toHaveText(text.ms.format);
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    expect(results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious")).toEqual([]);
    await proofAtTitle(page, `k5-${width}`);
  });
}
