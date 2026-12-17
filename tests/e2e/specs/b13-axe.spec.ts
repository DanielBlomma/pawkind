import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { texts } from "./b12t";
import { draftId, publishedId, saveNewCampaigns } from "./b13-seed";
import { locales, saveSettings, settingModes } from "./pages";

/** B-13 criterion 6: the editor, its preview and a published preview have no critical or serious axe issue. */
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoIssues(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await select.locator("option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
  expect(themes.length).toBeGreaterThan(1);
  for (const theme of themes) {
    await select.selectOption(theme);
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    const issues = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => v.id);
    expect(issues, `theme ${theme}`).toEqual([]);
  }
}

for (const mode of settingModes) {
  for (const locale of locales) {
    test(`/${locale} draft editor, preview and published preview pass axe in each theme (${mode.name})`, async ({ page }) => {
      const t = texts[locale].DraftEditor;
      await saveSettings(page, mode.storage);
      await saveNewCampaigns(page);
      await page.goto(`/${locale}/shelters/drafts/${draftId}`);
      await expect(page.locator("main h1")).toHaveText(t.editTitle);
      await expectNoIssues(page);
      await page.getByRole("button", { name: t.preview }).click();
      await expect(page.locator("main h1")).toHaveText(t.previewTitle);
      await expectNoIssues(page);
      await page.goto(`/${locale}/shelters/drafts/${publishedId}`);
      await expect(page.getByRole("main").getByRole("status")).toContainText(t.publishedTitle);
      await expectNoIssues(page);
    });
  }
}
