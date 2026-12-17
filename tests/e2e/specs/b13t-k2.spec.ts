import { expect, test, type Locator } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { field, openDraft, parts } from "./b13t";

const edits = {
  en: { title: "A clear eye for Luna", story: "Luna came in May.\nShe likes sun.", need: "Eye surgery and pills." },
  ms: { title: "Mata jelas untuk Luna", story: "Luna datang pada Mei.\nDia suka matahari.", need: "Pembedahan dan ubat." },
};
// The visible text of the paragraphs, with the line breaks.
const lines = (a: Locator) => a.locator("p").evaluateAll((p) => p.map((x) => (x as HTMLElement).innerText));

// K2: the preview, the dashboard and the published preview show each edit.
for (const locale of locales) {
  test(`${locale}: K2 each edited part shows in the preview and after publish`, async ({ page }) => {
    const [t, main, e] = [texts[locale].DraftEditor, page.getByRole("main"), edits[locale]];
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    for (const part of parts) await field(page, locale, part).fill(e[part]);
    await main.getByRole("button", { name: t.preview }).click();
    const article = main.getByRole("article");
    await expect(article.getByRole("heading", { level: 2 })).toHaveText(e.title);
    expect(await lines(article)).toEqual([e.story, e.need]);
    await proof(page, locale === "en" ? "k2" : "k2-ms");
    await main.getByRole("button", { name: t.backToEdit }).click();
    for (const part of parts) await expect(field(page, locale, part)).toHaveValue(e[part]);
    await field(page, locale, "need").fill(`${e.need} 2`);
    await main.getByRole("button", { name: t.preview }).click();
    await expect(article).toContainText(`${e.need} 2`);
    await main.getByRole("button", { name: t.approve }).click();
    await expect(page).toHaveURL(/shelters$/);
    const card = main.getByRole("listitem").filter({ hasText: e.title });
    await card.getByRole("link", { name: t.previewLink }).click();
    await expect(article.getByRole("heading", { level: 2 })).toHaveText(e.title);
    expect(await lines(article)).toEqual([e.story, `${e.need} 2`]);
    done();
  });
}
