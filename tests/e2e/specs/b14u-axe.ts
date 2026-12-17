import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/** The critical and serious axe issues in each theme of the page as it is now. */
export async function axeIssues(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await select.locator("option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
  const issues: string[] = [];
  for (const theme of themes) {
    await select.selectOption(theme);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    for (const v of results.violations) if (v.impact === "critical" || v.impact === "serious") issues.push(`${theme}: ${v.id}`);
  }
  return { themes: themes.length, issues };
}
