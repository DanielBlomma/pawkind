import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./b15t";
import { states } from "./b15t-k5";

// K5: no critical or serious axe issue on each state of the sponsor pages, in en and ms and in each theme.
for (const locale of ["en", "ms"] as const) {
  for (const [name, reach] of Object.entries(states)) {
    test(`/${locale} sponsor ${name}: no critical or serious axe issue in each theme`, async ({ page }) => {
      await reach(page, locale);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        const html = expect(page.locator("html"));
        await (theme === "default" ? html.not.toHaveAttribute("data-theme") : html.toHaveAttribute("data-theme", theme));
        const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        const issues = result.violations
          .filter((v) => v.impact === "critical" || v.impact === "serious")
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
        expect(issues, `theme ${theme}`).toEqual([]);
      }
    });
  }
}
