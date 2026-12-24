import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** axe (all rules) at 1280 and 390 CSS px: no violation of any impact, the same as on the base (e353685e). */
export async function expectNoAxeIssue(page: Page, name: string) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const { violations } = await new AxeBuilder({ page }).analyze();
    const found = violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map((node) => node.target.join(" ")) }));
    expect(found, `${name} at ${width}`).toEqual([]);
  }
}
