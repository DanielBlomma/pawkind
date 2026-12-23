import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { setTheme, themes } from "../themes";

/** B-78 criterion 3: the default axe scan (all rules, no tag filter) has no critical or serious issue in each theme. */
export async function noSeriousAxeIssue(page: Page) {
  for (const theme of themes) {
    await setTheme(page, theme);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const issues = violations
      .filter(({ impact }) => impact === "critical" || impact === "serious")
      .map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map((node) => node.target.join(" ")) }));
    expect(issues, `theme ${theme}`).toEqual([]);
  }
}
