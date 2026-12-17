import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The critical and serious axe issues of the WCAG 2.2 A and AA rules. */
async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  return results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious");
}

/** The ids of the critical and serious axe issues. */
export async function seriousAxeIssues(page: Page) {
  return (await seriousViolations(page)).map((violation) => violation.id);
}

/** The ids and the elements of the critical and serious axe issues. */
export async function seriousAxeTargets(page: Page) {
  const issues = await seriousViolations(page);
  return issues.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target.join(" ")) }));
}

/** The values of the options of a select, for example the themes of the theme select. */
export const optionValues = (select: Locator) =>
  select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
