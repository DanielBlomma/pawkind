import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const locale of ["en", "ms"] as const) {
  test(`/${locale}/sponsors/dashboard without a sponsorship has no critical or serious axe issue in each theme`, async ({ page }) => {
    await page.goto(`/${locale}/sponsors/dashboard`);
    await expect(page.getByRole("main").getByRole("link")).toBeVisible();
    const select = page.getByRole("banner").getByRole("combobox");
    const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(themes.length).toBeGreaterThan(1);
    for (const theme of themes) {
      await select.selectOption(theme);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const issues = results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious");
      expect(issues.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
    }
  });
}
