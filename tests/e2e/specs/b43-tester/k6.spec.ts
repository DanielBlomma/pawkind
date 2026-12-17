import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { states } from "./axeStates";
import { locales, shots } from "./share";

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const [name, state] of Object.entries(states)) {
  for (const l of locales) {
    test(`B-43 K6 /${l} ${name}: axe finds no critical or serious issue in each theme`, async ({ page }) => {
      await state.open(page, l);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value));
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        await expect(select).toHaveValue(theme);
        await state.visible(page, l);
        const result = await new AxeBuilder({ page }).withTags(tags).analyze();
        const issues = result.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
        expect(issues.map((v) => v.id), `theme ${theme}`).toEqual([]);
        if (name === "after Link copied" && l === "en" && theme === themes[1]) await shots(page, "k6");
      }
    });
  }
}
