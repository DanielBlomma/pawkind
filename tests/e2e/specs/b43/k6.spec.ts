import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { blockClipboard, openReceipt, shareBox, stubShare } from "./share";
import { locales, text, type Locale } from "./texts";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function copyBlocked(page: Page, locale: Locale) {
  await shareBox(page).getByRole("button", { name: text[locale].copy }).click();
  await expect(shareBox(page).getByRole("status")).toContainText(text[locale].byHand);
}

// K6: axe on the receipt with the Share action. The receipt with Copy link and the links is in the shared axe check
// (pages.ts). These are the other two states.
const states = [
  { name: "with the Web Share API", setup: stubShare, act: async () => {} },
  { name: "after a blocked copy", setup: blockClipboard, act: copyBlocked },
];
for (const state of states) {
  for (const locale of locales) {
    test(`K6 /${locale} ${state.name} has no critical or serious axe issue in each theme`, async ({ page }) => {
      await state.setup(page);
      await openReceipt(page, locale);
      await state.act(page, locale);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
        const issues = results.violations
          .filter((v) => v.impact === "critical" || v.impact === "serious")
          .map((v) => ({ id: v.id, targets: v.nodes.map((node) => node.target.join(" ")) }));
        expect(issues, `theme ${theme}`).toEqual([]);
      }
    });
  }
}
