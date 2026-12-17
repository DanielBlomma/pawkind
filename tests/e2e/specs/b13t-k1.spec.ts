import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { field, openDraft, parts } from "./b13t";

const rm = "RM\u00a01,500";
const draft = {
  en: ["Help Luna: Eye surgery", "Luna is a cat. Age: 3 years.", `The funding target is ${rm}. The money pays for: Eye surgery`],
  ms: ["Bantu Luna: Eye surgery", "Luna ialah seekor kucing. Umur: 3 years.", `Sasaran dana ialah ${rm}. Wang ini membayar untuk: Eye surgery`],
};
const sources = { en: [["Luna", "Eye surgery"], ["Luna", "Cat", "3 years"], [rm, "Eye surgery"]], ms: [["Luna", "Eye surgery"], ["Luna", "Kucing", "3 years"], [rm, "Eye surgery"]] };

// K1: the draft and the preview have only the facts that the shelter typed, and each part shows its source facts.
for (const locale of locales) {
  test(`${locale}: K1 the draft and the preview have only the facts of the shelter`, async ({ page }) => {
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    for (const [i, part] of parts.entries()) {
      await expect(field(page, locale, part)).toHaveValue(draft[locale][i]);
      const dd = await page.locator(`#nc-${part}-sources dd`).allTextContents();
      expect(dd).toEqual(sources[locale][i]);
    }
    await proof(page, locale === "en" ? "k1" : "k1-ms");
    await page.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
    const article = page.getByRole("main").getByRole("article");
    await expect(article.getByRole("heading", { level: 2 })).toHaveText(draft[locale][0]);
    expect(await article.evaluate((e) => e.textContent)).toBe(draft[locale].join(""));
    expect(await page.getByRole("main").textContent()).not.toContain("vet.pdf");
    await proof(page, locale === "en" ? "k1-preview" : "k1-ms-preview");
    done();
  });
}
