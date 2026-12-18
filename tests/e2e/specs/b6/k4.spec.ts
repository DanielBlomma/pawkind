import { expect } from "@playwright/test";

import { seriousIssues } from "./axe";
import { allOn, labels } from "./data";
import { test } from "./fixture";
import { attributes } from "./page";

for (const mode of [
  { name: "standard", storage: {} },
  { name: "all settings on", storage: allOn },
]) {
  for (const locale of ["en", "ms"] as const) {
    for (const path of ["/settings", "/help"]) {
      test(`K4: /${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await page.addInitScript((values) => {
          for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
        }, mode.storage);
        await page.goto(`/${locale}${path}`);
        // The page under test is the real page, not a placeholder.
        if (path === "/settings") {
          for (const label of labels[locale]) await expect(page.getByRole("checkbox", { name: label })).toBeVisible();
        } else {
          const title = locale === "en" ? "Accessibility settings" : "Tetapan kebolehcapaian";
          await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
        }
        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) =>
          options.map((option) => (option as HTMLOptionElement).value),
        );
        expect(themes).toEqual(["default", "high-contrast"]);
        for (const theme of themes) {
          await select.selectOption(theme);
          expect((await attributes(page)).theme ?? "default").toBe(theme);
          const issues = await seriousIssues(page);
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}
