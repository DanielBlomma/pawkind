import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { applyTheme, themes } from "../themes";

/**
 * The full-site scan of the page as it is now, in each theme of the design system. The caller waits for the page
 * first: a state can hold a request open, so the scan does not wait for the network. The default scan has all rules:
 * the WCAG 2.2 A and AA rules and the best practices (B-78). It turns off no rule and excludes no element (B-138).
 */
export async function expectNoSeriousIssueInEachTheme(page: Page) {
  for (const theme of themes) {
    await applyTheme(page, theme);
    const results = await new AxeBuilder({ page }).options({ rules: { "target-size": { enabled: true } } }).analyze();
    const issues = results.violations
      .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
      .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
    expect(issues, `theme ${theme}`).toEqual([]);
  }
}
