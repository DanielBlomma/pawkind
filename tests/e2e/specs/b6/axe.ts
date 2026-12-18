import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { wcagTags } from "./data";

/** The critical and serious axe issues of the page. */
export async function seriousIssues(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  const issues = results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
  return issues;
}
