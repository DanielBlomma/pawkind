import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { setTheme, themes } from "./themes";

/** The critical and serious axe issues in each theme of the page as it is now. */
export async function axeIssues(page: Page) {
  const issues: string[] = [];
  for (const theme of themes) {
    await setTheme(page, theme);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    for (const v of results.violations) if (v.impact === "critical" || v.impact === "serious") issues.push(`${theme}: ${v.id}`);
  }
  return { themes: themes.length, issues };
}
