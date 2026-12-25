import { expect, test, type Page } from "@playwright/test";

import { locales, noConsoleErrors, photo, texts, type Loc } from "./b12t";
import { proof } from "./b12t-proof";
import { openDraft } from "./b13t";

/** The page has one heading with this title, and one label Suggestion that shows in it. */
async function expectLabel(page: Page, locale: Loc, title: string) {
  const { suggestion } = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  const heading = main.getByRole("heading", { level: 2, name: `${title} ${suggestion}`, exact: true });
  await expect(heading).toBeVisible();
  const label = heading.getByText(suggestion, { exact: true });
  await expect(label).toBeVisible();
  expect((await label.boundingBox())!.width).toBeGreaterThan(20);
  await expect(main.getByText(suggestion, { exact: true })).toHaveCount(1);
}

// K5: the heading of the photo tips (step 1, B-179) and of the draft text each show the label Suggestion (Cadangan).
for (const locale of locales) {
  test(`${locale}: K5 the draft and the photo tips have the label Suggestion`, async ({ page }) => {
    const done = noConsoleErrors(page);
    await page.goto(`/${locale}/shelters/new`);
    await page.getByRole("main").getByLabel(texts[locale].NewCampaign.photoLabel).setInputFiles(await photo(page));
    await expectLabel(page, locale, texts[locale].PhotoTips.title);
    await openDraft(page, locale);
    await expectLabel(page, locale, texts[locale].DraftEditor.textTitle);
    await proof(page, locale === "en" ? "k5" : "k5-ms");
    done();
  });
}
