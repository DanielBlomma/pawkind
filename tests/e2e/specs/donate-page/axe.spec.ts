import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { setTheme, themes } from "../themes";

// pages.ts checks the first state of each page. This checks the error state with the open amount field.
for (const locale of ["en", "ms"]) {
  test(`/${locale} amount step with an error has no critical or serious axe issue in each theme`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate`);
    await page.locator('input[value="other"]').check();
    await page.locator("main button[type=submit]").click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    for (const theme of themes) {
      await setTheme(page, theme);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const issues = results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious");
      expect(issues.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
    }
  });
}
