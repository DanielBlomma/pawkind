import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { seriousAxeIssues } from "../proofSteps";
import { expectCampaignNotFound } from "./expectCampaignNotFound";
import { locales, routes } from "./steps";

test.use({ document404: true });

for (const { name, suffix } of routes) {
  for (const locale of locales) {
    const path = `/${locale}/campaigns/unknown${suffix}`;
    test(`${name} ${path} has no critical or serious axe issue in each theme`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(404);
      await expectCampaignNotFound(page, locale);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value),
      );
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        const lang = await new AxeBuilder({ page })
          .withRules(["html-has-lang", "html-lang-valid", "valid-lang"])
          .analyze();
        expect(lang.violations.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
        expect(lang.passes.map((rule) => rule.id), `theme ${theme}`).toEqual(
          expect.arrayContaining(["html-has-lang", "html-lang-valid"]),
        );
        expect(await seriousAxeIssues(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
