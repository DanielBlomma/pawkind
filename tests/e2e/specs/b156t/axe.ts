import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** All axe rules on the page as it is now, also target-size: no critical and no serious issue. */
export async function expectNoSeriousIssue(page: Page, theme: string, width: number) {
  const { violations } = await new AxeBuilder({ page }).options({ rules: { "target-size": { enabled: true } } }).analyze();
  const serious = violations.filter(({ impact }) => impact === "critical" || impact === "serious");
  const issues = serious.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target.join(" ")) }));
  expect(issues, `theme ${theme} at ${width} px`).toEqual([]);
}
