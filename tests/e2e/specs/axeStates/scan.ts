import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { applyTheme, themes } from "../themes";

/** The widths of the full-site scan (B-138 T3): the desktop of the projects, and a phone. */
export const widths = [1280, 390] as const;

/** Sets the width of the page before the page opens. A phone gets a phone height. */
export async function setWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 720 });
}

/**
 * The full-site scan of the page as it is now, in each theme of the design system. The caller waits for the page
 * first: a state can hold a request open, so the scan does not wait for the network. The default scan has all rules:
 * the WCAG 2.2 A and AA rules and the best practices (B-78). It turns off no rule and excludes no element (B-138).
 * Each result goes into the test report as the attachment "axe" (the proof file of B-138 T3).
 */
export async function expectNoSeriousIssueInEachTheme(page: Page) {
  const width = await page.evaluate(() => window.innerWidth);
  expect(width, "the width of the scanned page").toBe(page.viewportSize()?.width);
  for (const theme of themes) {
    await applyTheme(page, theme);
    const results = await new AxeBuilder({ page }).options({ rules: { "target-size": { enabled: true } } }).analyze();
    const found = results.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map((node) => node.target.join(" ")) }));
    const body = JSON.stringify({ url: page.url(), width, theme, passes: results.passes.length, violations: found });
    await test.info().attach("axe", { body, contentType: "application/json" });
    const issues = found.filter(({ impact }) => impact === "critical" || impact === "serious").map(({ id, targets }) => ({ id, targets }));
    expect(issues, `theme ${theme} at ${width} px`).toEqual([]);
  }
}
