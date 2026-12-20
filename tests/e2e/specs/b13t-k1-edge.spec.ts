import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { field, luna, openDraft } from "./b13t";

const story = { en: "Bo is a dog.", ms: "Bo ialah seekor anjing." };
const odd = "{animalName} <b>x</b> 'y' {target}";

// K1 edge cases: few facts (no age) and a care need with template and HTML text.
for (const locale of locales) {
  test(`${locale}: K1 few facts give a draft with no age`, async ({ page }) => {
    const done = noConsoleErrors(page);
    await openDraft(page, locale, { ...luna, name: "Bo", species: "dog", age: "" });
    await expect(field(page, locale, "story")).toHaveValue(story[locale]);
    const dog = texts[locale].NewCampaign.species.dog;
    expect(await page.locator("#nc-story-sources dd").allTextContents()).toEqual(["Bo", dog]);
    await page.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
    await expect(page.getByRole("main").getByRole("article")).not.toContainText(/Age|Umur|3 years/);
    done();
  });

  test(`${locale}: K1 the text of the shelter stays plain text`, async ({ page }) => {
    const done = noConsoleErrors(page);
    await openDraft(page, locale, { ...luna, care: odd });
    await expect(field(page, locale, "title")).toHaveValue(`${locale === "en" ? "Help" : "Bantu"} Luna: ${odd}`);
    await page.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
    const article = page.getByRole("main").getByRole("article");
    await expect(article.getByRole("heading", { level: 2 })).toContainText(odd);
    await expect(article.locator("b")).toHaveCount(0);
    done();
  });
}
