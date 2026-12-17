import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { box, locales, messages, openReceipt, shots } from "./share";
import type { Locale } from "./share";
import { stubShare } from "./stub";

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Check the controls first, so axe sees them.
const states = {
  "Share": async (page: Page, l: Locale) => {
    await stubShare(page);
    await openReceipt(page, l);
    await expect(box(page).getByRole("button", { name: messages[l].share })).toBeVisible();
  },
  "Copy link and links": async (page: Page, l: Locale) => {
    await openReceipt(page, l);
    await expect(box(page).getByRole("link")).toHaveCount(3);
  },
  "after Link copied": async (page: Page, l: Locale) => {
    await page.context().grantPermissions(["clipboard-write"]);
    await openReceipt(page, l);
    await box(page).getByRole("button", { name: messages[l].copyLink }).click();
    await expect(box(page).getByRole("status")).toHaveText(messages[l].linkCopied);
  },
};

for (const [name, open] of Object.entries(states)) {
  for (const l of locales) {
    test(`B-43 K6 /${l} ${name}: axe finds no critical or serious issue in each theme`, async ({ page }) => {
      await open(page, l);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value));
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        const result = await new AxeBuilder({ page }).withTags(tags).analyze();
        const issues = result.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
        expect(issues.map((v) => v.id), `theme ${theme}`).toEqual([]);
        if (name === "after Link copied" && l === "en" && theme === themes[1]) await shots(page, "k6");
      }
    });
  }
}
