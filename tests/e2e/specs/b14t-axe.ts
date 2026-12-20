import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { setTheme, themes } from "./themes";

/** In each theme: the given parts are visible, then axe finds no critical or serious issue. */
export async function axeEachTheme(page: Page, visible: Locator[]) {
  for (const theme of themes) {
    await setTheme(page, theme);
    for (const part of visible) await expect(part, theme).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const issues = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(issues.map((v) => `${theme}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  }
}
