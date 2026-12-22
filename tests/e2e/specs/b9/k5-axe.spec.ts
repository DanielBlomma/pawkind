import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { saveSettings, settingModes } from "../pages";
import { setTheme, themes } from "../themes";
import { locales, wcagTags } from "./data";
import { test } from "./fixture";
import { states } from "./states";

// K5: axe finds no critical or serious issue in the flow, in en and ms, in each theme, with and without the settings.
for (const mode of settingModes) {
  for (const locale of locales) {
    for (const [state, open] of Object.entries(states)) {
      test(`K5 /${locale} ${state} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await open(page, locale);
        for (const theme of themes) {
          await setTheme(page, theme);
          const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
          const issues = results.violations
            .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
            .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
