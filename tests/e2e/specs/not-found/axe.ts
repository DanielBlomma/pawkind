import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { setTheme, themes } from "../themes";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The critical and serious axe issues of the page as it shows now. */
export async function seriousIssues(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
}

/** All axe issues of the lang rules (any impact), and the critical and serious issues, in each theme. */
export async function expectNoAxeIssue(page: Page) {
  for (const theme of themes) {
    await setTheme(page, theme);
    const lang = await new AxeBuilder({ page })
      .withRules(["html-has-lang", "html-lang-valid", "valid-lang", "html-xml-lang-mismatch"])
      .analyze();
    expect(lang.violations.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
    expect(lang.passes.map((rule) => rule.id), `theme ${theme}`).toEqual(
      expect.arrayContaining(["html-has-lang", "html-lang-valid"]),
    );
    expect(await seriousIssues(page), `theme ${theme}`).toEqual([]);
  }
}
