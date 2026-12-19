import { expect, type Page } from "@playwright/test";

import { optionValues, seriousAxeTargets } from "../axeSteps";
import { prepare, prototypePages } from "../b16/prototypePages";
import { texts } from "../b12t";
import { test } from "../consoleErrors";
import { locales } from "../pages";

/**
 * B-51 criterion 3 at a phone width: no critical or serious axe issue on each page, in en and ms, in each theme.
 * specs/axe.spec.ts checks 1280 CSS px. The new look puts parts in other places on a phone, so 390 and 320 also.
 */
test.use({ document404: true });

async function expectNoIssueInEachTheme(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await optionValues(select);
  expect(themes).toEqual(["default", "high-contrast"]);
  for (const theme of themes) {
    await select.selectOption(theme);
    expect(await seriousAxeTargets(page), `theme ${theme}`).toEqual([]);
  }
}

for (const width of [390, 320]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const locale of locales) {
      for (const path of prototypePages) {
        test(`/${locale}${path} has no critical or serious axe issue in each theme`, async ({ page }) => {
          await prepare(page);
          await page.goto(`/${locale}${path}`);
          await expect(page.locator("main h1")).toBeVisible();
          await expectNoIssueInEachTheme(page);
        });
      }

      test(`/${locale}: the preview of a draft has no critical or serious axe issue in each theme`, async ({ page }) => {
        await prepare(page);
        await page.goto(`/${locale}/shelters/drafts/draft-page-test`);
        await page.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
        await expect(page.locator("main h1")).toHaveText(texts[locale].DraftEditor.previewTitle);
        await expectNoIssueInEachTheme(page);
      });
    }
  });
}
