import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { test } from "./steps";

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}/sponsors with the campaign error and the amount error has no critical or serious axe issue in each theme`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors?amount=abc`);
    await page.getByRole("main").getByRole("button").last().click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    const select = page.getByRole("banner").getByRole("combobox");
    const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(themes.length).toBeGreaterThan(1);
    for (const theme of themes) {
      await select.selectOption(theme);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const issues = results.violations
        .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
        .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
      expect(issues, `theme ${theme}`).toEqual([]);
    }
  });
}
